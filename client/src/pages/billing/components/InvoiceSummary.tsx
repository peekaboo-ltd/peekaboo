import type { ReactNode } from 'react';
import { StatStrip } from '@/components/layout/InternalPage';
import { useI18n } from '@/i18n/i18n';
import type { TierBreakdown } from '@/types/organization.type';
import BreakdownTable from './BreakdownTable';

/** A bill's facts, then how its total is built up, then any note from pricing. */
const InvoiceSummary = ({
  facts,
  breakdown,
  currency,
  isLoading,
  errorMessage,
  note,
}: {
  facts: { label: string; value: ReactNode; hint?: ReactNode }[];
  breakdown?: TierBreakdown[];
  currency: string;
  isLoading?: boolean;
  errorMessage?: string;
  note?: string;
}) => {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-4">
      <StatStrip tone="money" items={facts} />
      <div className="flex flex-col gap-2">
        <h3 className="type-card-title">{t('billing.breakdown')}</h3>
        <BreakdownTable breakdown={breakdown} currency={currency} isLoading={isLoading} errorMessage={errorMessage} />
      </div>
      {note ? <p className="text-sm text-(--muted)">{note}</p> : null}
    </div>
  );
};

export default InvoiceSummary;
