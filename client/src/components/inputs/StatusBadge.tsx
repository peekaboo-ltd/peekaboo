import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/i18n';
import { getStatusTone, STATUS_PILL_CLASS, STATUS_TONE_CLASS, type StatusTone } from './statusTone';

/**
 * A status as a solid label: green when it finished well, slate while it is
 * moving, orange while it waits on someone, red when it stopped, grey before
 * anything happened. The words always carry the meaning, so colour is never
 * the only signal.
 */
export const StatusBadge = ({
  status,
  label,
  tone,
  className,
}: {
  status?: string;
  /** Text to show instead of the translated status. */
  label?: string;
  /** Override the tone derived from the status. */
  tone?: StatusTone;
  className?: string;
}) => {
  const { t } = useI18n();
  return (
    <span className={cn(STATUS_PILL_CLASS, STATUS_TONE_CLASS[tone ?? getStatusTone(status)], className)}>
      {label ?? t(`status.${(status || 'inactive').toLowerCase()}`)}
    </span>
  );
};
