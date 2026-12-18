import { statusLabel as formatStatus } from '@/components/inputs/statusTone';
import { useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Controller, useForm, useFieldArray } from 'react-hook-form';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faPlus } from '@fortawesome/free-solid-svg-icons';
import { toast } from 'sonner';
import Button from '@/components/inputs/Button';
import Input from '@/components/inputs/Input';
import Select from '@/components/inputs/Select';
import { StatusBadge } from '@/components/inputs/StatusBadge';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useFetchBusinessPlanByIdQuery, useFetchBusinessPlanOrganizationCountQuery } from '@/api/queries/businessPlan.queries';
import { useUpdateBusinessPlanMutation, useDeactivateBusinessPlanMutation } from '@/api/mutations/businessPlan.mutations';
import { useFetchOrganizationsQuery } from '@/api/queries/organization.queries';
import type { UpdateBusinessPlanPayload, PricingTier } from '@/types/businessPlan.type';
import { BusinessPlanStatus, BillingPeriod } from '@/types/businessPlan.type';
import type { Organization } from '@/types/organization.type';
import { DetailLayout, DetailState, InternalPage, PageHeader, Section } from '@/components/layout/InternalPage';
import { SectionSkeleton } from '@/components/skeletons';
import { UUID } from '@/types';
import { controlClassName } from '@/components/inputs/control';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/i18n';

type PlanFormValues = {
  name: string;
  description?: string;
  currency: string;
  billingPeriod: BillingPeriod;
  status: BusinessPlanStatus;
  isDefault: boolean;
  isCustomPricing: boolean;
  badge?: string;
  features: { value: string }[];
  pricingTiers: PricingTier[];
  overflowRate: number | '';
  fallbackRate: number | '';
};

/** One plan: its details, features and pricing tiers, and the businesses on it. */
const ManageBusinessPlanPage = () => {
  const { t } = useI18n();
  const { id } = useParams<{ id: UUID }>();
  const navigate = useNavigate();

  const { data: planData, isFetching: isFetchingPlan } = useFetchBusinessPlanByIdQuery(id!, {
    skip: !id,
  });
  const { data: countData } = useFetchBusinessPlanOrganizationCountQuery(id!, {
    skip: !id,
  });
  const { data: orgsData, isFetching: isFetchingOrgs } = useFetchOrganizationsQuery({ page: 0, size: 200 }, { skip: !id });

  const [updateBusinessPlan, { isLoading: isUpdating }] = useUpdateBusinessPlanMutation();
  const [deactivateBusinessPlan, { isLoading: isDeactivating }] = useDeactivateBusinessPlanMutation();

  const plan = planData?.data;
  useDocumentTitle(plan?.name || t('businessPlan.manageDocTitle'));
  const orgCount = countData?.data?.count ?? 0;

  // Filter orgs that use this plan client-side
  const orgsOnPlan: Organization[] = (orgsData?.data?.rows ?? []).filter((org: Organization) => org.businessPlanId === id);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<PlanFormValues>({
    defaultValues: {
      name: '',
      description: '',
      currency: 'RWF',
      billingPeriod: BillingPeriod.MONTHLY,
      status: BusinessPlanStatus.ACTIVE,
      isDefault: false,
      isCustomPricing: false,
      badge: '',
      features: [],
      pricingTiers: [],
      overflowRate: '',
      fallbackRate: '',
    },
  });

  const { fields: featureFields, append: appendFeature, remove: removeFeature } = useFieldArray({ control, name: 'features' });

  const { fields: tierFields, append: appendTier, remove: removeTier } = useFieldArray({ control, name: 'pricingTiers' });

  const isCustomPricing = watch('isCustomPricing');

  useEffect(() => {
    if (plan) {
      reset({
        name: plan.name ?? '',
        description: plan.description ?? '',
        currency: plan.currency ?? 'RWF',
        billingPeriod: plan.billingPeriod ?? BillingPeriod.MONTHLY,
        status: plan.status ?? BusinessPlanStatus.ACTIVE,
        isDefault: plan.isDefault ?? false,
        isCustomPricing: plan.isCustomPricing ?? false,
        badge: plan.badge ?? '',
        features: (plan.features ?? []).map((f: string) => ({ value: f })),
        pricingTiers: plan.pricingTiers?.tiers ?? [],
        overflowRate: plan.pricingTiers?.overflowRate ?? '',
        fallbackRate: plan.pricingTiers?.fallbackRate ?? '',
      });
    }
  }, [plan, reset]);

  const onSubmit = handleSubmit(async (data) => {
    if (!id) return;
    try {
      const payload: UpdateBusinessPlanPayload = {
        name: data.name,
        description: data.description,
        currency: data.currency,
        billingPeriod: data.billingPeriod,
        status: data.status,
        isDefault: data.isDefault,
        isCustomPricing: data.isCustomPricing,
        badge: data.badge || undefined,
        features: data.features.map((f) => f.value).filter(Boolean),
        pricingTiers:
          !data.isCustomPricing && data.pricingTiers.length > 0
            ? {
                tiers: data.pricingTiers,
                overflowRate: data.overflowRate ? Number(data.overflowRate) : undefined,
                fallbackRate: data.fallbackRate ? Number(data.fallbackRate) : undefined,
              }
            : undefined,
      };

      await updateBusinessPlan({ id, data: payload }).unwrap();
      toast.success(t('businessPlan.updated'));
    } catch (error) {
      const message = (error as { data?: { message?: string } })?.data?.message || t('businessPlan.updateError');
      toast.error(message);
    }
  });

  const handleDelete = async () => {
    if (!id) return;
    if (orgCount > 0) {
      toast.error(t('businessPlan.activeOrganizationsError'));
      return;
    }
    if (!window.confirm(t('businessPlan.confirmDeactivate', { name: plan?.name ?? '' }))) return;
    try {
      await deactivateBusinessPlan(id).unwrap();
      toast.success(t('businessPlan.deactivatedSuccess'));
      navigate('/plans');
    } catch (error) {
      const message = (error as { data?: { message?: string } })?.data?.message || t('businessPlan.deactivateError');
      toast.error(message);
    }
  };

  // Build price display for stat card
  const priceDisplay = (() => {
    if (!plan) return '—';
    if (plan.isCustomPricing) return t('businessPlan.custom');
    if (plan.pricingTiers?.tiers?.length) {
      const tiers = plan.pricingTiers.tiers.filter((t) => !t.isCustom);
      if (tiers.length === 0) return t('businessPlan.custom');
      const prices = tiers
        .map(
          (t) => t.pricePerUnit ?? (t.totalPrice && t.maxQuantity ? Math.round(t.totalPrice / (t.maxQuantity - t.minQuantity + 1)) : null),
        )
        .filter((p): p is number => p != null);
      if (prices.length === 0) return t('businessPlan.custom');
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      return min === max
        ? `${plan.currency} ${min.toLocaleString()}`
        : `${plan.currency} ${min.toLocaleString()} – ${max.toLocaleString()}`;
    }
    if (plan.pricePerOrder != null) {
      return `${plan.currency} ${Number(plan.pricePerOrder).toLocaleString()}`;
    }
    return '—';
  })();

  if (!plan) {
    return isFetchingPlan ? (
      <DetailState loading message={t('businessPlan.loading')} />
    ) : (
      <DetailState message={t('businessPlan.notFound')} action={<Button route="/plans">{t('businessPlan.back')}</Button>} />
    );
  }

  return (
    <InternalPage>
      <PageHeader
        title={plan.name}
        breadcrumbs={[{ label: t('businessPlans.title'), to: '/plans' }]}
        status={plan.status ? <StatusBadge status={plan.status} /> : null}
        facts={t('businessPlan.planFacts', {
          price: priceDisplay,
          count: orgCount,
        })}
        actions={
          <>
            <Button
              type="button"
              danger
              onClick={handleDelete}
              disabled={orgCount > 0 || isDeactivating}
              isLoading={isDeactivating}
              title={orgCount > 0 ? t('businessPlan.hasOrganizations', { count: orgCount }) : undefined}
            >
              {t('businessPlan.deactivate')}
            </Button>
            <Button type="submit" form="plan-form" primary isLoading={isUpdating} disabled={isUpdating}>
              {t('businessPlan.saveChanges')}
            </Button>
          </>
        }
      />

      <DetailLayout
        main={
          <form id="plan-form" onSubmit={onSubmit} className="flex flex-col gap-5">
            <Section title={t('businessPlan.details')}>
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Controller
                    name="name"
                    control={control}
                    rules={{ required: t('validation.required') }}
                    render={({ field }) => (
                      <Input
                        {...field}
                        label={t('businessPlan.name')}
                        placeholder={t('businessPlan.namePlaceholder')}
                        required
                        errorMessage={errors.name?.message}
                      />
                    )}
                  />
                  <Controller
                    name="currency"
                    control={control}
                    rules={{ required: t('validation.required') }}
                    render={({ field }) => (
                      <Input
                        {...field}
                        label={t('businessPlan.currency')}
                        placeholder="RWF"
                        required
                        errorMessage={errors.currency?.message}
                      />
                    )}
                  />
                  <Controller
                    name="billingPeriod"
                    control={control}
                    render={({ field }) => (
                      <Select
                        label={t('businessPlan.billingPeriod')}
                        value={field.value}
                        onChange={field.onChange}
                        options={[
                          {
                            label: t('businessPlan.monthly'),
                            value: BillingPeriod.MONTHLY,
                          },
                          {
                            label: t('businessPlan.weekly'),
                            value: BillingPeriod.WEEKLY,
                          },
                          {
                            label: t('businessPlan.daily'),
                            value: BillingPeriod.DAILY,
                          },
                        ]}
                        placeholder={t('businessPlan.selectBillingPeriod')}
                      />
                    )}
                  />
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <Select
                        label={t('common.status')}
                        value={field.value}
                        onChange={field.onChange}
                        options={Object.values(BusinessPlanStatus).map((s) => ({
                          label: formatStatus(t, s),
                          value: s,
                        }))}
                        placeholder={t('businessPlan.selectStatus')}
                      />
                    )}
                  />
                  <Controller
                    name="badge"
                    control={control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        label={t('businessPlan.badge')}
                        placeholder={t('businessPlan.badgePlaceholder')}
                        value={field.value || ''}
                      />
                    )}
                  />
                </div>
                <Controller
                  name="description"
                  control={control}
                  render={({ field }) => (
                    <label className="flex flex-col gap-1 text-xs text-(--muted)">
                      {t('businessPlan.descriptionLabel')}
                      <textarea
                        {...field}
                        rows={3}
                        placeholder={t('businessPlan.descriptionPlaceholder')}
                        className={cn(controlClassName, 'h-auto resize-none px-3 py-2')}
                      />
                    </label>
                  )}
                />

                <Controller
                  name="isDefault"
                  control={control}
                  render={({ field }) => (
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="size-5 rounded-(--radius-control) border border-(--ink) accent-(--ink)"
                      />
                      <span className="text-sm text-(--ink)">
                        {t('businessPlan.setDefault')}
                        <span className="block text-xs text-(--muted)">{t('businessPlan.defaultHint')}</span>
                      </span>
                    </label>
                  )}
                />
              </div>
            </Section>

            <Section
              title={t('businessPlan.features')}
              actions={
                <button
                  type="button"
                  onClick={() => appendFeature({ value: '' })}
                  className="flex cursor-pointer items-center gap-1 text-sm text-(--ink) hover:underline"
                >
                  <FontAwesomeIcon icon={faPlus} className="size-3" aria-hidden="true" />
                  {t('businessPlan.addFeature')}
                </button>
              }
            >
              <div className="flex flex-col gap-2">
                {featureFields.length === 0 && <p className="text-sm text-(--muted)">{t('businessPlan.noFeatures')}</p>}
                {featureFields.map((field, index) => (
                  <div key={field.id} className="flex items-center gap-2">
                    <Controller
                      name={`features.${index}.value`}
                      control={control}
                      render={({ field: inputField }) => (
                        <input
                          {...inputField}
                          placeholder={t('businessPlan.featurePlaceholder', {
                            number: index + 1,
                          })}
                          className={cn(controlClassName, 'flex-1 px-3')}
                        />
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => removeFeature(index)}
                      aria-label={t('common.actions.delete')}
                      className="cursor-pointer p-2 text-(--muted) transition-colors hover:text-(--ink)"
                    >
                      <FontAwesomeIcon icon={faTrash} className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Section>

            <Section
              title={t('businessPlan.pricingTiers')}
              actions={
                isCustomPricing ? null : (
                  <button
                    type="button"
                    onClick={() =>
                      appendTier({
                        minQuantity: 0,
                        maxQuantity: null,
                        pricePerUnit: undefined,
                        totalPrice: undefined,
                        label: '',
                        isCustom: false,
                      })
                    }
                    className="flex cursor-pointer items-center gap-1 text-sm text-(--ink) hover:underline"
                  >
                    <FontAwesomeIcon icon={faPlus} className="size-3" aria-hidden="true" />
                    {t('businessPlan.addTier')}
                  </button>
                )
              }
            >
              <div className="flex flex-col gap-4">
                <Controller
                  name="isCustomPricing"
                  control={control}
                  render={({ field }) => (
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="size-5 rounded-(--radius-control) border border-(--ink) accent-(--ink)"
                      />
                      <span className="text-sm text-(--ink)">
                        {t('businessPlan.customPricing')}
                        <span className="block text-xs text-(--muted)">{t('businessPlan.customPricingHint')}</span>
                      </span>
                    </label>
                  )}
                />

                {!isCustomPricing && (
                  <>
                    {tierFields.length === 0 && <p className="text-sm text-(--muted)">{t('businessPlan.noTiers')}</p>}

                    <div className="flex flex-col gap-3">
                      {tierFields.map((field, index) => (
                        <div key={field.id} className="rounded-(--radius-card) border border-(--line) p-3">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs text-(--muted)">{t('businessPlan.tier', { number: index + 1 })}</span>
                            <button
                              type="button"
                              onClick={() => removeTier(index)}
                              aria-label={t('common.actions.delete')}
                              className="cursor-pointer p-1 text-(--muted) transition-colors hover:text-(--ink)"
                            >
                              <FontAwesomeIcon icon={faTrash} className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            <Controller
                              name={`pricingTiers.${index}.label`}
                              control={control}
                              render={({ field: inputField }) => (
                                <Input
                                  {...inputField}
                                  label={t('businessPlan.tierLabel')}
                                  placeholder={t('businessPlan.tierLabelPlaceholder')}
                                  value={inputField.value || ''}
                                />
                              )}
                            />
                            <Controller
                              name={`pricingTiers.${index}.minQuantity`}
                              control={control}
                              render={({ field: inputField }) => (
                                <Input
                                  {...inputField}
                                  label={t('businessPlan.minQuantity')}
                                  placeholder="0"
                                  type="number"
                                  required
                                  onChange={(e) => inputField.onChange(Number(e.target.value))}
                                />
                              )}
                            />
                            <Controller
                              name={`pricingTiers.${index}.maxQuantity`}
                              control={control}
                              render={({ field: inputField }) => (
                                <Input
                                  {...inputField}
                                  label={t('businessPlan.maxQuantity')}
                                  placeholder={t('businessPlan.unlimitedPlaceholder')}
                                  type="number"
                                  value={inputField.value ?? ''}
                                  onChange={(e) => inputField.onChange(e.target.value === '' ? null : Number(e.target.value))}
                                />
                              )}
                            />
                            <Controller
                              name={`pricingTiers.${index}.pricePerUnit`}
                              control={control}
                              render={({ field: inputField }) => (
                                <Input
                                  {...inputField}
                                  label={t('businessPlan.pricePerUnit')}
                                  placeholder="1500"
                                  type="number"
                                  value={inputField.value ?? ''}
                                  onChange={(e) => inputField.onChange(e.target.value === '' ? undefined : Number(e.target.value))}
                                />
                              )}
                            />
                            <Controller
                              name={`pricingTiers.${index}.totalPrice`}
                              control={control}
                              render={({ field: inputField }) => (
                                <Input
                                  {...inputField}
                                  label={t('businessPlan.packageTotal')}
                                  placeholder="48000"
                                  type="number"
                                  value={inputField.value ?? ''}
                                  onChange={(e) => inputField.onChange(e.target.value === '' ? undefined : Number(e.target.value))}
                                />
                              )}
                            />
                          </div>

                          <Controller
                            name={`pricingTiers.${index}.isCustom`}
                            control={control}
                            render={({ field: checkboxField }) => (
                              <label className="flex items-center gap-2 cursor-pointer mt-3">
                                <input
                                  type="checkbox"
                                  checked={checkboxField.value || false}
                                  onChange={(e) => checkboxField.onChange(e.target.checked)}
                                  className="size-5 rounded-(--radius-control) border border-(--ink) accent-(--ink)"
                                />
                                <span className="text-xs text-(--muted)">{t('businessPlan.customTier')}</span>
                              </label>
                            )}
                          />
                        </div>
                      ))}
                    </div>

                    {tierFields.length > 0 && (
                      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                        <Controller
                          name="overflowRate"
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              label={t('businessPlan.overflowRate')}
                              placeholder="1500"
                              type="number"
                              value={field.value ?? ''}
                              onChange={(e) => field.onChange(e.target.value === '' ? '' : Number(e.target.value))}
                            />
                          )}
                        />
                        <Controller
                          name="fallbackRate"
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              label={t('businessPlan.fallbackRate')}
                              placeholder="1600"
                              type="number"
                              value={field.value ?? ''}
                              onChange={(e) => field.onChange(e.target.value === '' ? '' : Number(e.target.value))}
                            />
                          )}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </Section>
          </form>
        }
        side={
          <Section title={t('businessPlan.organizationsCount', { count: orgCount })}>
            {isFetchingOrgs ? (
              <SectionSkeleton rows={3} className="border-0 p-0" />
            ) : orgsOnPlan.length === 0 ? (
              <p className="text-sm text-(--muted)">{t('businessPlan.noOrganizations')}</p>
            ) : (
              <ul className="-mx-1 flex max-h-96 flex-col overflow-y-auto">
                {orgsOnPlan.map((org) => (
                  <li key={org.id}>
                    <Link
                      to={`/organizations/${org.id}`}
                      className="flex items-center justify-between gap-3 rounded-(--radius-control) px-1 py-2 hover:bg-(--surface)"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-(--ink)">{org.name}</span>
                        {org.email ? <span className="block truncate text-xs text-(--muted)">{org.email}</span> : null}
                      </span>
                      <StatusBadge status={org.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        }
      />
    </InternalPage>
  );
};

export default ManageBusinessPlanPage;
