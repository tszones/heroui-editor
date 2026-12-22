import { useLocale } from '@heroui/react';
import { useCallback } from 'react';
import { formatMessage } from './message-format.ts';

/** Fills labels such as `{count} more` with numbers written for the locale. */
export function useMessageFormat() {
  const { locale } = useLocale();
  return useCallback(
    (label: string, values: Record<string, string | number>) =>
      formatMessage(label, values, locale),
    [locale]
  );
}
