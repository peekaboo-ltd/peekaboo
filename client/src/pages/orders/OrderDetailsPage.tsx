import { useCallback, useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLazyGetOrderQuery } from '@/api/queries/orders.queries';
import { useLazyFetchPaymentsQuery } from '@/api/queries/payments.queries';
import {
  DetailLayout,
  DetailState,
  InternalPage,
  KeyValueList,
  PageHeader,
  Section,
} from '@/components/layout/InternalPage';
import { StatusBadge } from '@/components/inputs/StatusBadge';
import StepTrail, { type TrailStep } from '@/components/orders/StepTrail';
import InlineRiderSelect from '@/components/orders/InlineRiderSelect';
import OrderSetupHeroMap from '@/pages/public/orders/components/OrderSetupHeroMap';
import { buttonVariants } from '@/components/ui/button';
import { getWorkflowStatusForActivity, workflowStatuses } from '@/constants/order.constants';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useI18n, type Language } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import { useAppSelector } from '@/states/hooks';
import type { Order, OrderLocation, OrderStatus } from '@/types/order.type';
import type { OrderActivity } from '@/types/orderActivity.type';
import { OrderAssignmentStatus, type OrderAssignment } from '@/types/orderAssignment.type';
import { PaymentStatus, type Payment } from '@/types/payment.types';
import type { UserRole } from '@/types/user.type';
import type { UUID } from '@/types';
import { formatCurrency } from '@/utils/strings.util';

const locale = (language: Language) => (language === 'fr' ? 'fr-RW' : language === 'rw' ? 'rw-RW' : 'en-RW');

const formatDateTime = (value: Date | string | undefined, language: Language) => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleString(locale(language), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

const placeName = (location?: OrderLocation | null) =>
  location?.name || location?.formattedAddress || undefined;

const PAYMENT_BADGE: Record<string, string> = {
  [PaymentStatus.PENDING]: 'PENDING',
  [PaymentStatus.SUCCESSFUL]: 'PAID',
  [PaymentStatus.FAILED]: 'FAILED',
};

/** A party's name and phone on one line each; nothing when both are missing. */
const Party = ({ name, phone }: { name?: string; phone?: string }) =>
  name || phone ? (
    <span className="flex flex-col">
      {name ? <span>{name}</span> : null}
      {phone ? <span className="tabular text-(--muted)">{phone}</span> : null}
    </span>
  ) : null;

/**
 * Order details for the people who run deliveries: admin, staff and the
 * business that placed it. Customers and riders see the tracking page.
 */
const OrderDetailsPage = () => {
  const { t, language } = useI18n();
  const { id } = useParams();
  const { user } = useAppSelector((state) => state.auth);
  const canAssign = Boolean(
    user?.userRoles?.some((role: UserRole) => ['ADMIN', 'STAFF'].includes(role.role.name)),
  );

  const [getOrder, { data: orderData, isFetching, isError, isUninitialized }] = useLazyGetOrderQuery();
  const [fetchPayments, { data: paymentsData }] = useLazyFetchPaymentsQuery();

  const load = useCallback(() => {
    if (!id) return;
    getOrder({ id: id as UUID });
    fetchPayments({ entityId: id });
  }, [id, getOrder, fetchPayments]);

  useEffect(load, [load]);

  const order = orderData?.data as Order | undefined;
  const payments = (paymentsData?.data?.rows ?? []) as Payment[];
  useDocumentTitle(order?.referenceId ?? t('orderDetails.loading'));

  const history: TrailStep[] = useMemo(() => {
    const activities = [...(order?.activities ?? [])].sort(
      (a: OrderActivity, b: OrderActivity) =>
        new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
    );
    const reached = new Map<OrderStatus, OrderActivity>();
    activities.forEach((activity) => {
      const step = getWorkflowStatusForActivity(activity.status);
      if (step && !reached.has(step)) reached.set(step, activity);
    });
    const current =
      getWorkflowStatusForActivity(activities[0]?.status) ||
      getWorkflowStatusForActivity(order?.status);
    const currentIndex = workflowStatuses.findIndex((status) => status.key === current);

    return workflowStatuses.map((status, index) => ({
      key: status.key,
      label: t(`order.status.${status.key.toLowerCase()}.label`),
      icon: status.icon,
      timestamp: formatDateTime(reached.get(status.key)?.createdAt, language),
      state:
        index === currentIndex
          ? 'current'
          : reached.has(status.key) && index < currentIndex
            ? 'done'
            : 'upcoming',
    }));
  }, [order?.activities, order?.status, language, t]);

  if (!order) {
    return (
      <DetailState
        loading={isFetching || isUninitialized}
        message={isError ? t('orderDetails.notFound') : t('orderDetails.loading')}
        action={
          isError ? (
            <Link to="/orders" className={buttonVariants({ variant: 'outline' })}>
              {t('detail.back')}
            </Link>
          ) : null
        }
      />
    );
  }

  const assignment: OrderAssignment | undefined =
    order.assignments?.find(
      (item) =>
        item.status === OrderAssignmentStatus.ACTIVE || item.status === OrderAssignmentStatus.PENDING,
    ) ?? order.assignments?.[0];

  const fee = order.finalFee ?? order.quotedAmount ?? order.initialFee;
  const hasRoute = Boolean(order.locationFrom && order.locationTo);

  return (
    <InternalPage>
      <PageHeader
        breadcrumbs={[{ label: t('nav.sidebar.orders'), to: '/orders' }]}
        title={order.referenceId}
        status={<StatusBadge status={order.status} />}
        facts={[
          fee ? formatCurrency(fee) : null,
          formatDateTime(order.createdAt, language),
          order.createdBy?.name,
        ]
          .filter(Boolean)
          .join(', ')}
        actions={
          <Link
            to={`/p/orders/${order.id}/tracking`}
            className={buttonVariants({ variant: 'outline' })}
          >
            {t('orderDetails.customerView')}
          </Link>
        }
      />

      <DetailLayout
        main={
          <>
            <Section title={t('orderDetails.route')}>
              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <KeyValueList
                  items={[
                    { label: t('orderDetails.pickup'), value: placeName(order.locationFrom) },
                    { label: t('orderDetails.dropoff'), value: placeName(order.locationTo) },
                    {
                      label: t('orderDetails.distance'),
                      value: order.quotedDistanceKm ? `${Number(order.quotedDistanceKm).toFixed(1)} km` : null,
                    },
                    {
                      label: t('orderDetails.duration'),
                      value: order.quotedDurationMinutes ? `${Math.round(Number(order.quotedDurationMinutes))} min` : null,
                    },
                    { label: t('orderDetails.fee'), value: fee ? formatCurrency(fee) : null },
                  ]}
                />
                {hasRoute ? (
                  <OrderSetupHeroMap
                    pickup={order.locationFrom}
                    dropoff={order.locationTo}
                    className="aspect-[4/3] rounded-(--radius-control)"
                  />
                ) : null}
              </div>
            </Section>

            <Section>
              <KeyValueList
                layout="grid"
                items={[
                  {
                    label: t('orderDetails.sender'),
                    value: (
                      <Party
                        name={order.sender?.name || order.senderName}
                        phone={order.sender?.phoneNumber || order.senderPhoneNumber}
                      />
                    ),
                  },
                  {
                    label: t('orderDetails.recipient'),
                    value: (
                      <Party
                        name={order.recipient?.name || order.recipientName}
                        phone={order.recipient?.phoneNumber || order.recipientPhoneNumber}
                      />
                    ),
                  },
                  { label: t('orderDetails.description'), value: order.description, wide: true },
                  { label: t('orderDetails.notes'), value: order.notes, wide: true },
                ]}
              />
            </Section>

            <Section title={t('orderDetails.history')}>
              <StepTrail label={t('orderDetails.history')} steps={history} />
            </Section>
          </>
        }
        side={
          <>
            <Section title={t('orderDetails.rider')}>
              {assignment ? (
                <KeyValueList
                  items={[
                    {
                      label: t('orderDetails.rider'),
                      value: (
                        <Party name={assignment.assignedTo?.name} phone={assignment.assignedTo?.phoneNumber} />
                      ),
                    },
                    {
                      label: t('orderDetails.assignmentStatus'),
                      value: (
                        <Link to={`/assignments/${assignment.id}`} className="inline-flex items-center gap-2 hover:underline">
                          <StatusBadge status={assignment.status} />
                          <span className="text-(--muted)">{t('orderDetails.openAssignment')}</span>
                        </Link>
                      ),
                    },
                    { label: t('orderDetails.assignedBy'), value: assignment.createdBy?.name },
                  ]}
                />
              ) : (
                <p className="text-sm text-(--muted)">{t('orderDetails.noRider')}</p>
              )}
              {canAssign ? (
                <div className={cn(assignment && 'mt-3')}>
                  <InlineRiderSelect order={order} onAssigned={load} />
                </div>
              ) : null}
            </Section>

            <Section title={t('orderDetails.payments')} flush={payments.length > 0}>
              {payments.length ? (
                <ul className="divide-y divide-(--line)">
                  {payments.map((payment) => (
                    <li key={payment.id}>
                      <Link
                        to={`/payments/${payment.id}`}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-(--surface)"
                      >
                        <span className="min-w-0">
                          <span className="block tabular">{formatCurrency(payment.amount, payment.currency)}</span>
                          <span className="block text-xs text-(--muted)">
                            {formatDateTime(payment.paidAt || payment.createdAt, language)}
                          </span>
                        </span>
                        <StatusBadge status={PAYMENT_BADGE[payment.status] ?? payment.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-(--muted)">{t('orderDetails.noPayments')}</p>
              )}
            </Section>

            <Section title={t('orderDetails.details')}>
              <KeyValueList
                items={[
                  {
                    label: t('orderDetails.batch'),
                    value: order.batchId ? (
                      <Link to={`/batches/${order.batchId}`} className="hover:underline">
                        {t('orderDetails.batch')}
                      </Link>
                    ) : null,
                  },
                  { label: t('orderDetails.created'), value: formatDateTime(order.createdAt, language) },
                  { label: t('orderDetails.updated'), value: formatDateTime(order.updatedAt, language) },
                  { label: t('orderDetails.createdBy'), value: order.createdBy?.name },
                ]}
              />
            </Section>
          </>
        }
      />
    </InternalPage>
  );
};

export default OrderDetailsPage;
