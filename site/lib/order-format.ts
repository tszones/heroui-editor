import type { Locale } from '../i18n/config.ts';

/** `$29.00 USD`. The code says which dollar. */
export function formatAmount(cents: number, currency: string, locale: string) {
  const format = (currencyDisplay: 'narrowSymbol' | 'code') =>
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay,
    });
  const code = format('code')
    .formatToParts(0)
    .find(({ type }) => type === 'currency')?.value;
  return `${format('narrowSymbol').format(cents / 100)} ${code}`;
}

/** Short enough to read out, long enough to find the order. */
export function orderNumber(orderId: string) {
  return orderId.slice(0, 8);
}

/** Terms, section 6. The page offers a refund for as long. */
export const refundWindowMs = 14 * 24 * 60 * 60 * 1000;

/** The day in the buyer's likely time zone. Mail has no browser to ask. */
export function mailDate(ms: number, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeZone: locale === 'zh-CN' ? 'Asia/Shanghai' : 'UTC',
  }).format(ms);
}
