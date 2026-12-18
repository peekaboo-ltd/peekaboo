import { useParams } from 'react-router-dom';
import { useFetchOrganizationByIdQuery } from '@/api/queries/organization.queries';
import { InternalPage, PageHeader, Section } from '@/components/layout/InternalPage';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useI18n } from '@/i18n/i18n';
import type { UUID } from '@/types';
import type { Organization } from '@/types/organization.type';
import BusinessBillingHeader from './components/BusinessBillingHeader';
import ReportForm from './components/ReportForm';

/**
 * Billing report for a date range. Admins reach it from a business's billing
 * page (/billing/:orgId/report); a business reaches its own from the tabs.
 */
const BillingReportPage = () => {
  const { t } = useI18n();
  useDocumentTitle(t('billing.reportDocTitle'));
  const { orgId } = useParams<{ orgId?: string }>();
  const { data } = useFetchOrganizationByIdQuery(orgId as UUID, { skip: !orgId });
  const organization = (data as { data?: Organization } | undefined)?.data;

  return (
    <InternalPage>
      {orgId ? (
        <PageHeader
          title={t('billing.report')}
          breadcrumbs={[
            { label: t('billing.title'), to: '/billing' },
            { label: organization?.name || '…', to: `/billing/${orgId}` },
          ]}
          facts={organization?.name}
        />
      ) : (
        <BusinessBillingHeader />
      )}
      <Section title={t('billing.businessReport')} description={t('billing.reportPageDescription')}>
        <ReportForm organizationId={orgId} />
      </Section>
    </InternalPage>
  );
};

export default BillingReportPage;
