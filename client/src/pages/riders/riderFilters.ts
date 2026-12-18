import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export const formatDateForInput = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/** Date inputs hand back either a Date or a change event. */
export const resolveDateInputValue = (value: unknown) => {
  if (value instanceof Date) return formatDateForInput(value);
  return String((value as { target?: { value?: string } })?.target?.value || '');
};

/**
 * Filters kept in the URL, so a filtered view can be linked, survives a
 * reload, and comes back when the reader returns from a detail page.
 * Values equal to their default are left out of the URL.
 */
export const useUrlFilters = <T extends Record<string, string>>(defaults: T) => {
  const [params, setParams] = useSearchParams();

  const values = Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => [key, params.get(key) ?? fallback]),
  ) as T;

  const setFilters = useCallback(
    (patch: Partial<T>) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          Object.entries(patch).forEach(([key, value]) => {
            if (value === undefined || value === '' || value === defaults[key]) next.delete(key);
            else next.set(key, String(value));
          });
          return next;
        },
        { replace: true },
      );
    },
    // defaults is a literal at each call site; its identity changing each
    // render must not recreate the setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setParams],
  );

  return [values, setFilters] as const;
};

/** One custom-range rule for every rider view: one side alone means that day. */
export const normalizeRange = (timeframe: string, startDate: string, endDate: string) => {
  if (timeframe !== 'custom') return { startDate: undefined, endDate: undefined };
  if (startDate && !endDate) return { startDate, endDate: startDate };
  if (!startDate && endDate) return { startDate: endDate, endDate };
  if (startDate && endDate && startDate > endDate) return { startDate: endDate, endDate: startDate };
  return { startDate: startDate || undefined, endDate: endDate || undefined };
};
