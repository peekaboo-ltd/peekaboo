import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/i18n';

const DashboardError = ({ onRetry }: { onRetry?: () => void }) => {
  const { t } = useI18n();

  return (
    <main className="flex w-full flex-col items-start gap-3 py-10">
      <h1 className="type-page-title">{t('dashboard.failedToLoad')}</h1>
      <p className="text-sm text-(--muted)">{t('dashboard.tryRefreshing')}</p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          {t('dashboard.tryAgain')}
        </Button>
      ) : null}
    </main>
  );
};

export default DashboardError;
