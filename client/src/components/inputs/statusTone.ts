/**
 * What a status means to someone scanning a list, as one of five tones:
 * finished well, moving, waiting on someone, stopped, or nothing yet.
 * Each tone is a solid fill with white text (see --status-* in index.css).
 */
export type StatusTone = 'done' | 'progress' | 'waiting' | 'failed' | 'neutral';

/** Payments store their status as a provider code; everything else uses words. */
const PAYMENT_CODES: Record<string, string> = { '01': 'SUCCESSFUL', '02': 'FAILED', '03': 'PENDING' };

/** The status as an upper-case word, with payment codes resolved. */
export const normalizeStatus = (status?: string | null): string => {
  const value = String(status ?? '').trim();
  return (PAYMENT_CODES[value] ?? value).toUpperCase();
};

/**
 * The translated label for a status. Falls back to the status itself in
 * sentence case ("BILLING_PAID" -> "Billing paid"), so a value the
 * translations don't know yet never shows as a raw message key.
 */
export const statusLabel = (t: (key: string) => string, status?: string | null): string => {
  const normalized = normalizeStatus(status) || 'INACTIVE';
  const key = `status.${normalized.toLowerCase()}`;
  const translated = t(key);
  if (translated !== key) return translated;
  const words = normalized.toLowerCase().replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const TONES: Record<Exclude<StatusTone, 'neutral'>, string[]> = {
  done: ['COMPLETED', 'DELIVERED', 'ACCEPTED', 'PAID', 'BILLING_PAID', 'SUCCESSFUL', 'PAYMENT_DEFERRED', 'SUCCEEDED'],
  progress: ['IN_TRANSIT', 'IN_PROGRESS', 'ASSIGNED', 'ACTIVE'],
  waiting: ['PENDING', 'CONFIRMED', 'WAITING', 'PROCESSING', 'REQUESTED'],
  failed: ['CANCELLED', 'REJECTED', 'FAILED', 'SUSPENDED'],
};

const LOOKUP = new Map<string, StatusTone>(
  Object.entries(TONES).flatMap(([tone, statuses]) => statuses.map((status) => [status, tone as StatusTone])),
);

export const getStatusTone = (status?: string | null): StatusTone =>
  (status && LOOKUP.get(normalizeStatus(status))) || 'neutral';

/** Fill and text per tone. Bright fills carry black text; failed carries white. */
export const STATUS_TONE_CLASS: Record<StatusTone, string> = {
  done: 'bg-(--status-done) text-(--status-done-on)',
  progress: 'bg-(--status-progress) text-(--status-progress-on)',
  waiting: 'bg-(--status-waiting) text-(--status-waiting-on)',
  failed: 'bg-(--status-failed) text-(--status-failed-on)',
  neutral: 'bg-(--status-neutral) text-(--status-neutral-on)',
};

/** The fill alone, for bars and dots that show a status without text. */
export const STATUS_TONE_FILL: Record<StatusTone, string> = {
  done: 'bg-(--status-done)',
  progress: 'bg-(--status-progress)',
  waiting: 'bg-(--status-waiting)',
  failed: 'bg-(--status-failed)',
  neutral: 'bg-(--status-neutral)',
};

/** Shared by StatusBadge and the Badge status variants. */
export const STATUS_PILL_CLASS =
  'inline-flex h-[22px] w-fit shrink-0 items-center whitespace-nowrap rounded-(--radius-badge) px-2 text-xs font-normal';
