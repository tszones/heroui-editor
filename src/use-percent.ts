import { useLocale } from '@heroui/react';
import { useMemo } from 'react';

/** Writes 40 the way the language does: "40%", "40 %" or "٤٠٪". */
export function usePercent() {
  const { locale } = useLocale();
  return useMemo(() => {
    const format = new Intl.NumberFormat(locale, {
      style: 'percent',
      maximumFractionDigits: 0,
    });
    return (value: number) => format.format(value / 100);
  }, [locale]);
}
