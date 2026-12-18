import { KeyValueSkeleton, LoadingRegion } from '@/components/skeletons';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, buttonVariants } from '@/components/ui/button';
import { StatusBadge } from '@/components/inputs/StatusBadge';
import {
  DetailLayout,
  DetailState,
  InternalPage,
  KeyValueList,
  PageHeader,
  Section,
} from '@/components/layout/InternalPage';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useGetOrder } from '@/hooks/orders/orders.hooks';
import { useGetPayment } from '@/hooks/payments/payment.hooks';
import { useI18n } from '@/i18n/i18n';
import { useAppSelector } from '@/states/hooks';
import { UUID } from '@/types';
import type { UserRole } from '@/types/user.type';
import {
  canRefundPayment,
  getPaymentRefunds,
  PaymentStatus,
  PaymentType,
} from '@/types/payment.types';
import { formatCurrency, formatDate } from '@/utils/strings.util';
import RefundPaymentModal from './RefundPaymentModal';

const formatDateLabel = (value?: string | Date) =>
  value ? formatDate(value, 'DD MMM YYYY, HH:mm') : undefined;

const PAYMENT_BADGE: Record<string, string> = {
  [PaymentStatus.PENDING]: 'PENDING',
  [PaymentStatus.SUCCESSFUL]: 'PAID',
  [PaymentStatus.FAILED]: 'FAILED',
};

const PaymentDetailsPage = () => {
  const { t } = useI18n();
  const { id } = useParams();
  useDocumentTitle(t('paymentDetails.docTitle'));

  const { payment } = useAppSelector((state) => state.payment);
  const { order } = useAppSelector((state) => state.order);
  const { user } = useAppSelector((state) => state.auth);
  // Only admins have the payments list; everyone else arrives from an order.
  const isAdmin = Boolean(user?.userRoles?.some((role: UserRole) => role.role.name === 'ADMIN'));
  const listCrumb = isAdmin
    ? { label: t('nav.sidebar.payments'), to: '/payments' }
    : { label: t('nav.sidebar.orders'), to: '/orders' };

  const { getPayment, isFetching: isFetchingPayment, error: paymentError } = useGetPayment();
  const { getOrder, isFetching: isFetchingOrder } = useGetOrder();
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const closeRefundModal = useCallback(() => setRefundModalOpen(false), []);
  const refetchPayment = useCallback(() => {
    if (id) getPayment(id as UUID);
  }, [id, getPayment]);

  useEffect(refetchPayment, [refetchPayment]);

  useEffect(() => {
    if (payment?.type === PaymentType.ORDER && payment?.entityId) {
      getOrder({ id: payment.entityId as UUID });
    }
  }, [payment?.entityId, payment?.type, getOrder]);

  // The store keeps the last payment viewed; only show it if it is this one.
  const current = payment?.id === id ? payment : undefined;

  if (!current) {
    return (
      <DetailState
        // Until the request fails, a missing payment is one still on its way.
        loading={isFetchingPayment || !paymentError}
        message={paymentError ? t('paymentDetails.notFound') : t('paymentDetails.loading')}
        action={
          <Link to={listCrumb.to} className={buttonVariants({ variant: 'outline' })}>
            {t('paymentDetails.back')}
          </Link>
        }
      />
    );
  }

  const methodLabelMap: Record<string, string> = {
    momo: t('payments.mobileMoney'),
    bank: t('payments.bank'),
    cc: t('payments.creditCard'),
    smartcash: 'SmartCash',
    spenn: 'Spenn',
  };

  const refunds = getPaymentRefunds(current);
  const legacyRefund = current.metadata?.mvendRefund;
  const linkedOrder =
    current.type === PaymentType.ORDER && order?.id === current.entityId ? order : undefined;

  return (
    <InternalPage>
      <PageHeader
        breadcrumbs={[listCrumb]}
        title={formatCurrency(current.amount, current.currency)}
        status={<StatusBadge status={PAYMENT_BADGE[current.status] ?? current.status} />}
        facts={[current.externalReferenceId, formatDateLabel(current.paidAt || current.createdAt)]
          .filter(Boolean)
          .join(', ')}
        actions={
          canRefundPayment(current) ? (
            <Button variant="outline" onClick={() => setRefundModalOpen(true)}>
              {t('paymentRefund.open')}
            </Button>
          ) : null
        }
      />

      <DetailLayout
        main={
          <>
            <Section title={t('detail.details')}>
              <KeyValueList
                items={[
                  { label: t('paymentDetails.method'), value: methodLabelMap[current.method] || current.method },
                  { label: t('paymentDetails.externalReference'), value: current.externalReferenceId },
                  { label: t('paymentDetails.descriptionLabel'), value: current.description },
                  { label: t('paymentDetails.created'), value: formatDateLabel(current.createdAt) },
                  { label: t('paymentDetails.updatedAt'), value: formatDateLabel(current.updatedAt) },
                  { label: t('paymentDetails.createdBy'), value: current.createdBy?.email },
                ]}
              />
            </Section>

            {refunds.length || legacyRefund ? (
              <Section title={t('detail.refunds')} flush>
                <ul className="divide-y divide-(--line)">
                  {refunds.map((refund) => (
                    <li key={refund.key} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                      <span className="min-w-0">
                        <span className="block tabular">{formatCurrency(refund.amount, current.currency)}</span>
                        <span className="block text-xs text-(--muted)">{formatDateLabel(refund.requestedAt)}</span>
                      </span>
                      <span className="text-(--muted)">{t(`paymentRefund.state.${refund.state}`)}</span>
                    </li>
                  ))}
                  {!refunds.length && legacyRefund ? (
                    <li className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                      <span className="tabular">{formatCurrency(legacyRefund.amount, current.currency)}</span>
                      <span className="text-(--muted)">{t(`paymentRefund.state.${legacyRefund.state}`)}</span>
                    </li>
                  ) : null}
                </ul>
              </Section>
            ) : null}
          </>
        }
        side={
          <>
            {current.customerName || current.customerPhone || current.customerEmail ? (
              <Section title={t('detail.customer')}>
                <KeyValueList
                  items={[
                    { label: t('paymentDetails.customerName'), value: current.customerName },
                    { label: t('paymentDetails.customerPhone'), value: current.customerPhone },
                    { label: t('paymentDetails.customerEmail'), value: current.customerEmail },
                  ]}
                />
              </Section>
            ) : null}

            {current.type === PaymentType.ORDER ? (
              <Section title={t('detail.order')}>
                {linkedOrder ? (
                  <KeyValueList
                    items={[
                      {
                        label: t('paymentDetails.linkedOrderRef'),
                        value: (
                          <Link to={`/orders/${linkedOrder.id}`} className="underline underline-offset-2">
                            {linkedOrder.referenceId}
                          </Link>
                        ),
                      },
                      {
                        label: t('paymentDetails.linkedOrderStatus'),
                        value: <StatusBadge status={linkedOrder.status} />,
                      },
                    ]}
                  />
                ) : isFetchingOrder ? (
                  <LoadingRegion label={t('paymentDetails.loadingOrder')}>
                    <KeyValueSkeleton rows={3} />
                  </LoadingRegion>
                ) : (
                  <p className="text-sm text-(--muted)">{t('paymentDetails.orderNotFound')}</p>
                )}
              </Section>
            ) : null}
          </>
        }
      />

      {refundModalOpen && (
        <RefundPaymentModal
          payment={current}
          open={refundModalOpen}
          onClose={closeRefundModal}
          onRefunded={refetchPayment}
        />
      )}
    </InternalPage>
  );
};

export default PaymentDetailsPage;
