import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Button from '@/components/inputs/Button';
import Input from '@/components/inputs/Input';
import { useAdminRefundPayment } from '@/hooks/payments/payment.hooks';
import {
  getRefundableAmount,
  Payment,
  REFUND_REASONS,
  RefundReason,
} from '@/types/payment.types';
import { formatCurrency } from '@/utils/strings.util';
import { useI18n } from '@/i18n/i18n';
import { useState } from 'react';

interface RefundPaymentModalProps {
  payment: Payment;
  open: boolean;
  onClose: () => void;
  onRefunded: () => void;
}

const RefundPaymentModal = ({ payment, open, onClose, onRefunded }: RefundPaymentModalProps) => {
  const { t } = useI18n();
  const refundable = getRefundableAmount(payment);
  const [reason, setReason] = useState<RefundReason>('requested_by_customer');
  const [amount, setAmount] = useState<string>(String(refundable));
  const { refundPayment, isLoading } = useAdminRefundPayment(() => {
    onClose();
    onRefunded();
  });

  const refundAmount = Number(amount);
  const amountIsValid =
    Number.isInteger(refundAmount) && refundAmount > 0 && refundAmount <= refundable;

  const handleSubmit = () => {
    if (!amountIsValid) return;
    refundPayment({
      id: payment.id,
      reason,
      // Omitting the amount asks for the full remainder.
      amount: refundAmount === refundable ? undefined : refundAmount,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('paymentRefund.title')}</DialogTitle>
          <DialogDescription>
            {t('paymentRefund.description', {
              amount: formatCurrency(refundable, payment.currency),
              phone: payment.customerPhone || '—',
            })}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <Input
            label={t('paymentRefund.amount')}
            type="number"
            min={1}
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          {!amountIsValid && (
            <p className="text-xs text-(--danger)">
              {t('paymentRefund.amountInvalid', { max: formatCurrency(refundable, payment.currency) })}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-normal">{t('paymentRefund.reason')}</label>
            <Select value={reason} onValueChange={(value) => setReason(value as RefundReason)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REFUND_REASONS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {t(`paymentRefund.reason.${value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" onClick={onClose}>
            {t('common.actions.cancel')}
          </Button>
          <Button
            primary
            type="submit"
            onClick={handleSubmit}
            disabled={!amountIsValid}
            isLoading={isLoading}
          >
            {t('paymentRefund.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RefundPaymentModal;
