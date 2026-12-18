import { useMemo } from 'react';
import {
  useFetchMyBillingBreakdownQuery,
  useFetchMyBillingEstimateQuery,
  useFetchMyBillingHistoryQuery,
  useFetchMyOrganizationQuery,
} from '@/api/queries/organization.queries';
import { useI18n, type I18nContextValue } from '@/i18n/i18n';
import type { UUID } from '@/types';
import type { OrganizationBillingSummary } from '@/types/organization.type';
import { pickCurrentDue, resolveBillingCurrency, rowsOf } from './billing.utils';

/** The signed-in business's bill for this period, with its estimate and breakdown. */
export const useMyBilling = () => {
  const { t } = useI18n();
  const { data: orgResp } = useFetchMyOrganizationQuery();
  const billings = useFetchMyBillingHistoryQuery(undefined);
  const rows = useMemo(() => rowsOf<OrganizationBillingSummary>(billings.data), [billings.data]);
  const currentDue = useMemo(() => pickCurrentDue(rows), [rows]);

  const estimate = useFetchMyBillingEstimateQuery(currentDue?.id as UUID, { skip: !currentDue?.id });
  const breakdown = useFetchMyBillingBreakdownQuery(currentDue?.id as UUID, { skip: !currentDue?.id });
  const estimateData = estimate.data?.data;
  const breakdownData = breakdown.data?.data;
  const organization = orgResp?.data;

  return {
    organization,
    currentDue,
    isLoading: billings.isLoading,
    refetch: billings.refetch,
    estimate: estimateData,
    estimateLoading: estimate.isFetching,
    estimateError: Boolean(estimate.error),
    breakdown: breakdownData,
    breakdownLoading: breakdown.isFetching,
    breakdownError: Boolean(breakdown.error),
    amount: estimateData?.totalAmount || currentDue?.totalAmount || 0,
    currency: resolveBillingCurrency(estimateData?.currency, breakdownData?.currency, currentDue?.currency, currentDue?.businessPlan?.currency),
    breakdownRows: breakdownData?.breakdown || estimateData?.breakdown || [],
    totalOrders: breakdownData?.totalOrders || currentDue?.totalOrders || 0,
    planName: breakdownData?.planName || currentDue?.businessPlan?.name || organization?.businessPlan?.name || t('billing.noPlan'),
    billingPeriod: breakdownData?.billingPeriod || organization?.businessPlan?.billingPeriod || organization?.billingPeriod,
    periodStart: breakdownData?.periodStart || currentDue?.periodStart,
    periodEnd: breakdownData?.periodEnd || currentDue?.periodEnd,
  };
};

export type MyBilling = ReturnType<typeof useMyBilling>;

/** Why the business can't pay right now, or '' when it can. Pass phoneError when the number is invalid. */
export const payBlocker = (billing: MyBilling, t: I18nContextValue['t'], phoneError?: string) => {
  if (!billing.currentDue) return t('billing.noUnpaid');
  if (billing.estimateLoading) return t('billing.estimateLoading');
  if (billing.estimateError) return t('billing.estimateError');
  if (billing.amount <= 0) return t('billing.noAmountDue');
  if (phoneError !== undefined) return phoneError || t('billing.validPhone');
  return '';
};
