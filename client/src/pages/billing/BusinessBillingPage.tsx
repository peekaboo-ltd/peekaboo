import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/inputs/Button';
import { InternalPage, Section, StatStrip } from '@/components/layout/InternalPage';
import { SectionSkeleton } from '@/components/skeletons';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useI18n } from '@/i18n/i18n';
import { formatCurrency } from '@/utils/strings.util';
import { formatBillingPeriodRange, resolveInvoiceIdentifier } from './billing.utils';
import BreakdownTable from './components/BreakdownTable';
import BusinessBillingHeader from './components/BusinessBillingHeader';
import PaymentModal from './components/PaymentModal';
import { payBlocker, useMyBilling } from './useMyBilling';

/** What the business owes this period, how it adds up, and paying it early. */
const BusinessBillingPage = () => {
  const { t } = useI18n();
  useDocumentTitle(t('billing.docTitle'));
  const navigate = useNavigate();
  const billing = useMyBilling();
  const [paying, setPaying] = useState(false);
  const blocker = payBlocker(billing, t);

  return (
    <InternalPage>
      <BusinessBillingHeader
        facts={billing.organization ? t('billing.planFacts', { plan: billing.planName, period: (billing.billingPeriod || '').toLowerCase() || '—' }) : null}
        actions={
          <Button type="button" primary disabled={Boolean(blocker)} onClick={() => setPaying(true)}>
            {t('billing.payNow')}
          </Button>
        }
      />

      {billing.isLoading ? (
        <SectionSkeleton rows={4} />
      ) : !billing.currentDue ? (
        <Section>
          <p className="text-sm text-(--muted)">{t('billing.noUnpaid')}</p>
        </Section>
      ) : (
        <>
          <StatStrip tone="money"
            items={[
              { label: t('billing.amountDueNow'), value: formatCurrency(billing.amount, billing.currency) },
              { label: t('billing.deliveriesSoFar'), value: billing.totalOrders, to: '/billing/deliveries' },
              { label: t('billing.period'), value: formatBillingPeriodRange(billing.periodStart, billing.periodEnd, t) || '—' },
            ]}
          />

          <Section
            title={t('billing.breakdown')}
            description={t('billing.invoiceNumber', { invoice: resolveInvoiceIdentifier(billing.currentDue) })}
          >
            <div className="flex flex-col gap-3">
              <BreakdownTable
                breakdown={billing.breakdownRows}
                currency={billing.currency}
                isLoading={billing.breakdownLoading || billing.estimateLoading}
                errorMessage={billing.breakdownError || billing.estimateError ? t('billing.currentBreakdownError') : undefined}
              />
              {billing.estimate?.note ? <p className="text-sm text-(--muted)">{billing.estimate.note}</p> : null}
              <p className="text-sm text-(--muted)">{blocker || t('billing.paymentActive')}</p>
            </div>
          </Section>

          <details className="group text-sm">
            <summary className="w-fit cursor-pointer text-(--muted) hover:text-(--ink)">{t('billing.estimateHow')}</summary>
            <ul className="mt-2 max-w-[68ch] list-disc space-y-1 pl-5 text-(--muted)">
              <li>{t('billing.estimatePeriodRule')}</li>
              <li>{t('billing.estimatePackageRule')}</li>
              <li>{t('billing.estimateFallbackRule')}</li>
              <li>{t('billing.estimateOverflowRule')}</li>
              <li>{t('billing.estimateChangeRule')}</li>
            </ul>
          </details>
        </>
      )}

      <PaymentModal
        billing={billing}
        isOpen={paying}
        onClose={() => setPaying(false)}
        onPaid={() => {
          setPaying(false);
          billing.refetch();
          navigate('/billing/history');
        }}
      />
    </InternalPage>
  );
};

export default BusinessBillingPage;
