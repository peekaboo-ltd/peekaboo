import { InternalPage, PageHeader, Section } from '@/components/layout/InternalPage';
import { UserStatus } from '@/constants/user.constants';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useFetchRiderManagementAttendanceById } from '@/hooks/users/users.hooks';
import { useI18n } from '@/i18n/i18n';
import { formatAttendanceDateTime } from '@/utils/riderMedia.util';
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { RiderDetailFallback } from './riderDetailShared';
import { useRiderManagementBack } from './useRiderManagementBack';

const RiderAttendanceDetailsPage = () => {
  const { t } = useI18n();
  const { proofId } = useParams();
  const goBack = useRiderManagementBack();
  useDocumentTitle(t('riderManagement.attendanceDocTitle'));

  const {
    fetchRiderManagementAttendanceById,
    attendance,
    isFetching,
    isUninitialized,
    isError,
  } = useFetchRiderManagementAttendanceById();

  useEffect(() => {
    if (!proofId) return;
    fetchRiderManagementAttendanceById(proofId);
  }, [fetchRiderManagementAttendanceById, proofId]);

  if (!proofId) {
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

  if (isError || !attendance) {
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
        breadcrumbs={[
          { label: t('nav.section.riders'), to: '/riders' },
          { label: t('nav.sidebar.attendance'), to: '/riders/attendance' },
        ]}
        title={attendance.riderName || t('riderManagement.rider')}
        facts={[
          t('riderManagement.attendanceEvent', {
            event: attendance.status === UserStatus.ACTIVE ? t('riderManagement.checkIn') : t('riderManagement.checkOut'),
            time: formatAttendanceDateTime(attendance.timestamp),
          }),
          attendance.locationLabel,
        ]
          .filter(Boolean)
          .join(', ')}
      />
      <Section>
        <img
          src={attendance.imageUrl}
          alt={t('riderManagement.proofAlt', {
            name: attendance.riderName || t('riderManagement.rider'),
          })}
          className="max-h-[32rem] w-full rounded-(--radius-control) bg-(--surface) object-contain"
        />
      </Section>
    </InternalPage>
  );
};

export default RiderAttendanceDetailsPage;
