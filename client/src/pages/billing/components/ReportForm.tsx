import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import Button from '@/components/inputs/Button';
import { controlClassName } from '@/components/inputs/control';
import { ENVIRONMENTS } from '@/constants/environments.constants';
import { useI18n } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import { localStorageUtil } from '@/utils/localStorage.util';
import { formatDateInput } from '../billing.utils';

type ReportAction = 'download' | 'email';

/**
 * Date range plus download or email. Admins pass the business; a business
 * gets its own report.
 */
const ReportForm = ({ organizationId }: { organizationId?: string }) => {
  const { t } = useI18n();
  const defaultStart = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return formatDateInput(date);
  }, []);
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(() => formatDateInput(new Date()));
  const [busy, setBusy] = useState<ReportAction | null>(null);

  const run = async (action: ReportAction) => {
    if (!startDate || !endDate) return toast.error(t('billing.reportSelectDates'));
    if (new Date(startDate).getTime() > new Date(endDate).getTime()) return toast.error(t('billing.reportDateOrder'));
    const token = localStorageUtil.getItem('token');
    if (!token) return toast.error(t('billing.signInContinue'));

    setBusy(action);
    try {
      const query = new URLSearchParams({ ...(organizationId ? { organizationId } : {}), startDate, endDate });
      const response = await fetch(`${ENVIRONMENTS.API_URL}/dashboard/business-report/${action}?${query.toString()}`, {
        method: action === 'download' ? 'GET' : 'POST',
        headers: { authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(t(action === 'download' ? 'billing.reportDownloadError' : 'billing.reportEmailError'));

      if (action === 'download') {
        const objectUrl = URL.createObjectURL(await response.blob());
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = ['peekaboo_business_report', organizationId, startDate, endDate].filter(Boolean).join('_') + '.html';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(objectUrl);
        toast.success(t('billing.reportDownloaded'));
      } else {
        toast.success(t('billing.reportEmailed'));
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('billing.reportActionError'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-xl">
        <label className="flex flex-col gap-1 text-xs text-(--muted)">
          {t('billing.startDate')}
          <input type="date" className={cn(controlClassName, 'px-3')} value={startDate} max={endDate} onChange={(event) => setStartDate(event.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-(--muted)">
          {t('billing.endDate')}
          <input type="date" className={cn(controlClassName, 'px-3')} value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} />
        </label>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-sm text-(--muted)">
        <li>{t('billing.reportIncludesBreakdown')}</li>
        <li>{t('billing.reportIncludesActivity')}</li>
        <li>{t('billing.reportIncludesEstimate')}</li>
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button type="button" primary isLoading={busy === 'download'} disabled={Boolean(busy)} onClick={() => run('download')}>
          {t('billing.downloadReport')}
        </Button>
        <Button type="button" isLoading={busy === 'email'} disabled={Boolean(busy)} onClick={() => run('email')}>
          {t('billing.emailReport')}
        </Button>
      </div>
      <p className="text-xs text-(--muted)">{t('billing.reportSchedule')}</p>
    </div>
  );
};

export default ReportForm;
