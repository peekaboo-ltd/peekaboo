import { statusLabel as formatStatus } from '@/components/inputs/statusTone';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useAssignBusinessPlanMutation, useUpdateOrganizationMutation } from '@/api/mutations/organization.mutations';
import Modal from '@/components/Modal';
import Button from '@/components/inputs/Button';
import Input from '@/components/inputs/Input';
import Select from '@/components/inputs/Select';
import { StatusBadge } from '@/components/inputs/StatusBadge';
import TelInput from '@/components/inputs/TelInput';
import { controlClassName } from '@/components/inputs/control';
import { DetailLayout, DetailState, InternalPage, KeyValueList, PageHeader, Section } from '@/components/layout/InternalPage';
import OrganizationMembers from '@/containers/organizations/OrganizationMembers';
import { useFetchBusinessPlans } from '@/hooks/business-plan/businessPlan.hooks';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useFetchOrganizationById } from '@/hooks/organization/organization.hooks';
import { useI18n } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import { useAppSelector } from '@/states/hooks';
import type { UUID } from '@/types';
import type { BusinessPlan } from '@/types/businessPlan.type';
import { BillingPeriod, OrganizationStatus } from '@/types/organization.type';
import { validateRwandanPhoneNumber } from '@/utils/phone.util';

type OrgFormValues = {
  name: string;
  description?: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  tin?: string;
  status: OrganizationStatus;
  billingPeriod?: BillingPeriod;
  paymentTermsDays?: number;
};

/** "Standard, 500 RWF per order" or how the plan is priced. */
const usePlanPricing = () => {
  const { t } = useI18n();
  return (plan: BusinessPlan) =>
    plan.isCustomPricing
      ? t('businessPlan.customPricing')
      : plan.pricePerOrder != null
        ? t('businessPlan.perOrder', { currency: plan.currency, price: Number(plan.pricePerOrder).toLocaleString() })
        : plan.billingPeriod
          ? t(`businessPlan.${plan.billingPeriod.toLowerCase()}`)
          : t('organization.volumePricing');
};

/** One business: who it is, which plan it pays on, and its people. Editing opens a dialog. */
const ManageOrganizationPage = () => {
  const { t } = useI18n();
  const { id } = useParams<{ id: UUID }>();
  const { organization } = useAppSelector((state) => state.organization);
  const { businessPlansList } = useAppSelector((state) => state.businessPlan);
  const { fetchOrganizationById, isFetching } = useFetchOrganizationById();
  const { fetchBusinessPlans, page: plansPage, size: plansSize } = useFetchBusinessPlans();
  const [updateOrganization, { isLoading: isUpdating }] = useUpdateOrganizationMutation();
  const [assignBusinessPlan, { isLoading: isAssigning }] = useAssignBusinessPlanMutation();
  const [editing, setEditing] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const pricing = usePlanPricing();
  useDocumentTitle(organization?.name || t('organization.manageDocTitle'));

  // The store keeps the last organization opened; only trust it once it matches the URL.
  const current = organization?.id === id ? organization : undefined;

  useEffect(() => {
    if (id) fetchOrganizationById(id);
  }, [id, fetchOrganizationById]);

  useEffect(() => {
    fetchBusinessPlans({ page: plansPage, size: plansSize });
  }, [plansPage, plansSize, fetchBusinessPlans]);

  const currentPlan = useMemo(
    () => businessPlansList.find((plan) => plan?.id === current?.businessPlanId),
    [businessPlansList, current?.businessPlanId],
  );

  const { control, handleSubmit, reset, formState: { errors } } = useForm<OrgFormValues>();

  useEffect(() => {
    if (!current) return;
    reset({
      name: current.name ?? '',
      description: current.description ?? '',
      email: current.email ?? '',
      phoneNumber: current.phoneNumber ?? '',
      address: current.address ?? '',
      tin: current.tin ?? '',
      status: current.status ?? OrganizationStatus.ACTIVE,
      billingPeriod: current.billingPeriod ?? BillingPeriod.MONTHLY,
      paymentTermsDays: current.paymentTermsDays ?? 30,
    });
    setSelectedPlanId(current.businessPlanId ?? '');
  }, [current, reset]);

  const save = handleSubmit(async (data) => {
    if (!id) return;
    try {
      await updateOrganization({ id, data }).unwrap();
      toast.success(t('organization.updated'));
      setEditing(false);
      fetchOrganizationById(id);
    } catch (error) {
      toast.error((error as { data?: { message?: string } })?.data?.message || t('organization.updateError'));
    }
  });

  const assignPlan = async () => {
    if (!id || !selectedPlanId) return;
    try {
      await assignBusinessPlan({ id, businessPlanId: selectedPlanId }).unwrap();
      toast.success(t('organization.planAssigned'));
      fetchOrganizationById(id);
    } catch (error) {
      toast.error((error as { data?: { message?: string } })?.data?.message || t('organization.planAssignError'));
    }
  };

  if (!current) {
    return isFetching || !organization ? (
      <DetailState loading message={t('organization.loading')} />
    ) : (
      <DetailState message={t('organization.notFound')} action={<Button route="/organizations">{t('organization.back')}</Button>} />
    );
  }

  const period = current.billingPeriod ? t(`businessPlan.${current.billingPeriod.toLowerCase()}`) : undefined;

  return (
    <InternalPage>
      <PageHeader
        title={current.name}
        breadcrumbs={[{ label: t('organizations.title'), to: '/organizations' }]}
        status={current.status ? <StatusBadge status={current.status} /> : null}
        facts={[current.email, current.phoneNumber].filter(Boolean).join(', ') || null}
        actions={
          <>
            <Button route={`/billing/${current.id}`}>{t('organization.billing')}</Button>
            <Button type="button" primary onClick={() => setEditing(true)}>
              {t('common.actions.edit')}
            </Button>
          </>
        }
      />

      <DetailLayout
        main={
          <>
            <Section title={t('organization.details')}>
              <KeyValueList
                items={[
                  { label: t('organization.emailLabel'), value: current.email },
                  { label: t('organization.phone'), value: current.phoneNumber },
                  { label: t('organization.tin'), value: current.tin },
                  { label: t('organization.address'), value: current.address },
                  { label: t('organization.billingPeriod'), value: period },
                  {
                    label: t('organization.paymentTerms'),
                    value: current.paymentTermsDays != null ? t('organization.paymentTermsDays', { days: current.paymentTermsDays }) : undefined,
                  },
                  { label: t('organization.descriptionLabel'), value: current.description },
                ]}
              />
            </Section>
            <section className="flex flex-col gap-2">
              <h2 className="type-card-title">{t('organization.members')}</h2>
              <OrganizationMembers organizationId={id} />
            </section>
          </>
        }
        side={
          <Section title={t('businessPlans.title')}>
            <div className="flex flex-col gap-3">
              <div>
                <p className="text-sm text-(--ink)">{currentPlan?.name ?? t('organization.noPlan')}</p>
                {currentPlan ? <p className="text-xs text-(--muted)">{pricing(currentPlan)}</p> : null}
              </div>
              <Select
                label={t('organization.assignPlan')}
                value={selectedPlanId}
                onChange={setSelectedPlanId}
                options={businessPlansList.map((plan) => ({ label: `${plan.name} (${pricing(plan)})`, value: plan?.id ?? '' }))}
                placeholder={t('organization.selectPlan')}
              />
              <Button
                type="button"
                onClick={assignPlan}
                disabled={!selectedPlanId || selectedPlanId === current.businessPlanId || isAssigning}
                isLoading={isAssigning}
              >
                {t('organization.assignPlan')}
              </Button>
            </div>
          </Section>
        }
      />

      <Modal isOpen={editing} onClose={() => setEditing(false)} heading={t('organization.editInformation')}>
        <form onSubmit={save} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Controller
              name="name"
              control={control}
              rules={{ required: t('validation.required') }}
              render={({ field }) => (
                <Input {...field} label={t('organization.name')} placeholder={t('organization.namePlaceholder')} required errorMessage={errors.name?.message} />
              )}
            />
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <Input {...field} label={t('organization.emailLabel')} placeholder={t('organization.emailPlaceholder')} type="email" errorMessage={errors.email?.message} />
              )}
            />
            <Controller
              name="phoneNumber"
              control={control}
              rules={{ validate: (value) => validateRwandanPhoneNumber(value, false) }}
              render={({ field }) => (
                <TelInput {...field} label={t('organization.phone')} placeholder={t('organization.phonePlaceholder')} errorMessage={errors.phoneNumber?.message} />
              )}
            />
            <Controller
              name="tin"
              control={control}
              render={({ field }) => <Input {...field} label={t('organization.tin')} placeholder={t('organization.tin')} errorMessage={errors.tin?.message} />}
            />
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <Select
                  label={t('common.status')}
                  value={field.value}
                  onChange={field.onChange}
                  options={Object.values(OrganizationStatus).map((status) => ({ label: formatStatus(t, status), value: status }))}
                  placeholder={t('organization.selectStatus')}
                />
              )}
            />
            <Controller
              name="billingPeriod"
              control={control}
              render={({ field }) => (
                <Select
                  label={t('organization.billingPeriod')}
                  value={field.value}
                  onChange={field.onChange}
                  options={Object.values(BillingPeriod).map((value) => ({ label: t(`businessPlan.${value.toLowerCase()}`), value }))}
                  placeholder={t('organization.selectBillingPeriod')}
                />
              )}
            />
            <Controller
              name="paymentTermsDays"
              control={control}
              render={({ field }) => (
                <Input {...field} label={t('organization.paymentTerms')} placeholder="30" type="number" errorMessage={errors.paymentTermsDays?.message} />
              )}
            />
            <Controller
              name="address"
              control={control}
              render={({ field }) => (
                <Input {...field} label={t('organization.address')} placeholder={t('organization.addressPlaceholder')} errorMessage={errors.address?.message} />
              )}
            />
          </div>
          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <label className="flex flex-col gap-1 text-xs text-(--muted)">
                {t('organization.descriptionLabel')}
                <textarea {...field} rows={3} placeholder={t('organization.descriptionPlaceholder')} className={cn(controlClassName, 'h-auto resize-none px-3 py-2')} />
              </label>
            )}
          />
          <footer className="flex justify-end gap-2 border-t border-(--line) pt-3">
            <Button type="button" onClick={() => setEditing(false)}>
              {t('common.actions.cancel')}
            </Button>
            <Button type="submit" primary isLoading={isUpdating} disabled={isUpdating}>
              {t('organization.saveChanges')}
            </Button>
          </footer>
        </form>
      </Modal>
    </InternalPage>
  );
};

export default ManageOrganizationPage;
