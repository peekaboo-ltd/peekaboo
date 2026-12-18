import { useEffect, useRef } from 'react';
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
import { useGetOrderAssignment } from '@/hooks/orders/orderAssignments.hooks';
import { useI18n, type Language } from '@/i18n/i18n';
import { useAppDispatch, useAppSelector } from '@/states/hooks';
import {
  setAcceptOrderAssignmentModal,
  setRejectOrderAssignmentModal,
  setSelectedOrderAssignment,
} from '@/states/slices/orderAssignment.slice';
import { UUID } from '@/types';
import type { UserRole } from '@/types/user.type';
import { formatCurrency } from '@/utils/strings.util';
import AcceptOrderAssignment from './AcceptOrderAssignment';
import RejectOrderAssignment from './RejectOrderAssignment';

const formatDateLabel = (value: string | Date | undefined, language: Language) => {
  if (!value) return undefined;
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleString(language === 'fr' ? 'fr-RW' : language === 'rw' ? 'rw-RW' : 'en-RW', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

/** Name and phone stacked; nothing when both are missing. */
const Party = ({ name, phone }: { name?: string; phone?: string }) =>
  name || phone ? (
    <span className="flex flex-col">
      {name ? <span>{name}</span> : null}
      {phone ? <span className="tabular text-(--muted)">{phone}</span> : null}
    </span>
  ) : null;

const OrderAssignmentDetails = () => {
  const { t, language } = useI18n();
  const dispatch = useAppDispatch();
  const { orderAssignment, acceptOrderAssignmentModal, rejectOrderAssignmentModal } = useAppSelector(
    (state) => state.orderAssignment,
  );
  const { user } = useAppSelector((state) => state.auth);
  const { id } = useParams();
  useDocumentTitle(t('assignments.detailsDocTitle'));

  const { getOrderAssignment, isFetching, error } = useGetOrderAssignment();

  useEffect(() => {
    if (id) getOrderAssignment({ id: id as UUID });
  }, [id, getOrderAssignment]);

  // Reload once an accept or reject dialog closes so the status is current.
  const dialogOpen = acceptOrderAssignmentModal || rejectOrderAssignmentModal;
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !dialogOpen && id) getOrderAssignment({ id: id as UUID });
    wasOpen.current = dialogOpen;
  }, [dialogOpen, id, getOrderAssignment]);

  const current = orderAssignment?.id === id ? orderAssignment : undefined;

  if (!current) {
    return (
      <DetailState
        // Until the request fails, a missing assignment is one still on its way.
        loading={isFetching || !error}
        message={error ? t('assignments.notFound') : t('assignments.loading')}
        action={
          <Link to="/assignments" className={buttonVariants({ variant: 'outline' })}>
            {t('detail.back')}
          </Link>
        }
      />
    );
  }

  const order = current.order;
  const canRespond =
    current.status === 'PENDING' &&
    Boolean(user?.userRoles?.some((role: UserRole) => ['RIDER', 'ADMIN'].includes(role.role.name)));

  const respond = (action: 'accept' | 'reject') => {
    dispatch(setSelectedOrderAssignment(current));
    dispatch(action === 'accept' ? setAcceptOrderAssignmentModal(true) : setRejectOrderAssignmentModal(true));
  };

  const fee = order?.finalFee ?? order?.initialFee;

  return (
    <InternalPage>
      <PageHeader
        breadcrumbs={[{ label: t('nav.sidebar.assignments'), to: '/assignments' }]}
        title={order?.referenceId || t('assignments.fallbackTitle')}
        status={<StatusBadge status={current.status} />}
        facts={[current.assignedTo?.name, formatDateLabel(current.createdAt, language)].filter(Boolean).join(', ')}
        actions={
          canRespond ? (
            <>
              <Button variant="outline" onClick={() => respond('reject')}>
                {t('assignments.reject')}
              </Button>
              <Button onClick={() => respond('accept')}>{t('assignments.accept')}</Button>
            </>
          ) : null
        }
      />

      <DetailLayout
        main={
          <Section title={t('detail.delivery')}>
            <KeyValueList
              items={[
                {
                  label: t('assignments.sender'),
                  value: (
                    <Party
                      name={order?.sender?.name || order?.senderName}
                      phone={order?.sender?.phoneNumber || order?.senderPhoneNumber}
                    />
                  ),
                },
                {
                  label: t('assignments.recipient'),
                  value: (
                    <Party
                      name={order?.recipient?.name || order?.recipientName}
                      phone={order?.recipient?.phoneNumber || order?.recipientPhoneNumber}
                    />
                  ),
                },
                { label: t('orderDetails.pickup'), value: order?.locationFrom?.name || order?.locationFrom?.formattedAddress },
                { label: t('orderDetails.dropoff'), value: order?.locationTo?.name || order?.locationTo?.formattedAddress },
                { label: t('orderDetails.fee'), value: fee ? formatCurrency(fee) : null },
                { label: t('orderDetails.notes'), value: order?.notes },
                { label: t('assignments.description'), value: current.description || order?.description },
              ]}
            />
          </Section>
        }
        side={
          <Section title={t('orderDetails.assignmentStatus')}>
            <KeyValueList
              items={[
                {
                  label: t('detail.order'),
                  value: order ? (
                    <Link to={`/orders/${order.id}`} className="inline-flex items-center gap-2 hover:underline">
                      <span>{order.referenceId}</span>
                      <StatusBadge status={order.status} />
                    </Link>
                  ) : null,
                },
                {
                  label: t('assignments.assignedRider'),
                  value: (
                    <Party name={current.assignedTo?.name} phone={current.assignedTo?.phoneNumber} />
                  ),
                },
                { label: t('assignments.assignedBy'), value: current.createdBy?.name || t('assignments.system') },
                { label: t('detail.assignedAt'), value: formatDateLabel(current.createdAt, language) },
                { label: t('orderDetails.updated'), value: formatDateLabel(current.updatedAt, language) },
              ]}
            />
          </Section>
        }
      />

      <AcceptOrderAssignment />
      <RejectOrderAssignment />
    </InternalPage>
  );
};

export default OrderAssignmentDetails;
