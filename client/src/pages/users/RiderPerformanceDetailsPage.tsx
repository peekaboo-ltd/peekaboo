import { StatusBadge } from '@/components/inputs/StatusBadge';
import {
  DetailLayout,
  InternalPage,
  KeyValueList,
  PageHeader,
  Section,
} from '@/components/layout/InternalPage';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useFetchRiderManagementPerformanceByRiderId } from '@/hooks/users/users.hooks';
import { useI18n } from '@/i18n/i18n';
import { formatCurrency, formatNumbers } from '@/utils/strings.util';
import { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { RiderDetailFallback } from './riderDetailShared';
import { useRiderManagementBack } from './useRiderManagementBack';

const RiderPerformanceDetailsPage = () => {
  const { t } = useI18n();
  const { riderId } = useParams();
  const [searchParams] = useSearchParams();
  const goBack = useRiderManagementBack();
  useDocumentTitle(t('riderManagement.performanceDocTitle'));

  const {
    fetchRiderManagementPerformanceByRiderId,
    rider,
    isFetching,
    isUninitialized,
    isError,
  } = useFetchRiderManagementPerformanceByRiderId();

  const timeframe = searchParams.get('timeframe') || undefined;
  const startDate = searchParams.get('startDate') || undefined;
  const endDate = searchParams.get('endDate') || undefined;
  const search = searchParams.get('search') || undefined;
  const riderStatus = searchParams.get('status') || undefined;
  const sortBy = searchParams.get('sortBy') || undefined;
  const sortOrder = searchParams.get('sortOrder') || undefined;

  useEffect(() => {
    if (!riderId) return;
    fetchRiderManagementPerformanceByRiderId({
      riderId,
      timeframe,
      startDate,
      endDate,
      search,
      status: riderStatus,
      sortBy,
      sortOrder,
    });
  }, [
    endDate,
    fetchRiderManagementPerformanceByRiderId,
    riderId,
    riderStatus,
    search,
    sortBy,
    sortOrder,
    startDate,
    timeframe,
  ]);

  if (!riderId) {
    return (
      <RiderDetailFallback
        message={t('riderManagement.notFound')}
        backLabel={t('riderManagement.back')}
        onBack={goBack}
      />
    );
  }

  if (isUninitialized || isFetching) {
    return (
      <RiderDetailFallback
        loading
        message={t('riderManagement.loadingDetails')}
        backLabel={t('riderManagement.back')}
        onBack={goBack}
      />
    );
  }

  if (isError || !rider) {
    return (
      <RiderDetailFallback
        message={t('riderManagement.notFound')}
        backLabel={t('riderManagement.back')}
        onBack={goBack}
      />
    );
  }

  return (
    <InternalPage>
      <PageHeader
        breadcrumbs={[{ label: t('nav.sidebar.performance'), to: '/riders' }]}
        title={rider.riderName || t('riderManagement.rider')}
        status={<StatusBadge status={rider.riderStatus} />}
        facts={`#${rider.rank}`}
      />
      <DetailLayout
        main={
          <Section title={t('nav.sidebar.performance')}>
            <KeyValueList
              layout="grid"
              hideEmpty={false}
              items={[
                { label: t('riderManagement.totalDeliveries'), value: formatNumbers(rider.totalDeliveriesCompleted) || '0' },
                { label: t('riderManagement.totalEarnings'), value: formatCurrency(rider.totalEarnings, 'RWF') },
                { label: t('riderManagement.canceled'), value: formatNumbers(rider.canceledDeliveries) || '0' },
                { label: t('riderManagement.failed'), value: formatNumbers(rider.failedDeliveries) || '0' },
                { label: t('riderManagement.activeDays'), value: formatNumbers(rider.activeDays) || '0' },
                { label: t('riderManagement.activeHours'), value: formatNumbers(rider.activeHours) || '0' },
              ]}
            />
          </Section>
        }
        side={
          <Section>
            <KeyValueList
              items={[
                { label: t('riderManagement.phone'), value: rider.riderPhoneNumber },
                { label: t('riderManagement.email'), value: rider.riderEmail },
              ]}
            />
          </Section>
        }
      />
    </InternalPage>
  );
};

export default RiderPerformanceDetailsPage;
