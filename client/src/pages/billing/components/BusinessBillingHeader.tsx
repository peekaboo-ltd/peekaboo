import type { ReactNode } from 'react';
import { PageHeader } from '@/components/layout/InternalPage';
import PageTabs from '@/components/layout/PageTabs';
import { useI18n } from '@/i18n/i18n';

/** Title and the four billing pages a business moves between. */
const BusinessBillingHeader = ({ facts, actions }: { facts?: ReactNode; actions?: ReactNode }) => {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t('billing.title')} facts={facts} actions={actions} />
      <PageTabs
        label={t('billing.title')}
        tabs={[
          { label: t('billing.tabs.current'), to: '/billing' },
          { label: t('billing.tabs.deliveries'), to: '/billing/deliveries' },
          { label: t('billing.tabs.history'), to: '/billing/history' },
          { label: t('billing.tabs.report'), to: '/billing/report' },
        ]}
      />
    </div>
  );
};

export default BusinessBillingHeader;
