import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useMarkMyBillingAsPaidMutation } from '@/api/mutations/organization.mutations';
import Modal from '@/components/Modal';
import Button from '@/components/inputs/Button';
import TelInput from '@/components/inputs/TelInput';
import { useI18n } from '@/i18n/i18n';
import { useAppSelector } from '@/states/hooks';
import { formatCurrency } from '@/utils/strings.util';
import { validateAndFormatPhoneNumber } from '@/utils/phone.util';
import { formatBillingPeriodRange } from '../billing.utils';
import { payBlocker, type MyBilling } from '../useMyBilling';
import InvoiceSummary from './InvoiceSummary';

/** Settle the current bill early: review the estimate, confirm the contact number, pay. */
const PaymentModal = ({ billing, isOpen, onClose, onPaid }: { billing: MyBilling; isOpen: boolean; onClose: () => void; onPaid: () => void }) => {
  const { t } = useI18n();
  const { user } = useAppSelector((state) => state.auth);
  const [phone, setPhone] = useState('');
  const [markMyBillingAsPaid, { isLoading }] = useMarkMyBillingAsPaidMutation();

  useEffect(() => {
    if (isOpen) setPhone(billing.organization?.phoneNumber || user?.phoneNumber || '');
  }, [isOpen, billing.organization?.phoneNumber, user?.phoneNumber]);

  const validation = useMemo(() => (phone.trim() ? validateAndFormatPhoneNumber(phone) : null), [phone]);
  const blocker = payBlocker(billing, t, validation?.isValid === false ? validation.error || '' : undefined);

  const pay = async () => {
    if (!billing.currentDue || blocker) return;
    try {
      await markMyBillingAsPaid({
        billingId: billing.currentDue.id,
        amountPaid: billing.amount,
        notes: validation?.e164 ? `Business payment contact: ${validation.e164}` : undefined,
      }).unwrap();
      toast.success(t('billing.paymentSuccess'));
      onPaid();
    } catch (error) {
      toast.error((error as { data?: { message?: string } })?.data?.message || t('billing.paymentError'));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} heading={t('billing.paymentWorkflow')} description={t('billing.paymentWorkflowDescription')}>
      <div className="flex flex-col gap-5">
        <InvoiceSummary
          facts={[
            { label: t('billing.amountNow'), value: formatCurrency(billing.amount, billing.currency) },
            { label: t('billing.currentPlan'), value: billing.planName },
            { label: t('billing.period'), value: formatBillingPeriodRange(billing.periodStart, billing.periodEnd, t) },
            { label: t('billing.deliveriesSoFar'), value: String(billing.totalOrders) },
          ]}
          breakdown={billing.estimate?.breakdown || billing.breakdownRows}
          currency={billing.currency}
          isLoading={billing.estimateLoading}
          errorMessage={billing.estimateError ? t('billing.estimateError') : undefined}
          note={billing.estimate?.note}
        />
        <TelInput
          value={phone}
          onChange={setPhone}
          label={t('billing.businessPhone')}
          placeholder={t('billing.businessPhonePlaceholder')}
          errorMessage={validation?.error}
        />
        <p className="text-xs text-(--muted)">{t('billing.earlyPaymentNote')}</p>
        {blocker ? <p className="text-sm text-(--danger)">{blocker}</p> : null}
        <footer className="flex justify-end gap-2 border-t border-(--line) pt-3">
          <Button type="button" onClick={onClose}>
            {t('common.actions.cancel')}
          </Button>
          <Button type="button" primary isLoading={isLoading} disabled={Boolean(blocker)} onClick={pay}>
            {t('billing.payAmount', { amount: formatCurrency(billing.amount, billing.currency) })}
          </Button>
        </footer>
      </div>
    </Modal>
  );
};

export default PaymentModal;
