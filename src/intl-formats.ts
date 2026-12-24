const dates = new Map<string, Intl.DateTimeFormat>();
const relatives = new Map<string, Intl.RelativeTimeFormat>();
const collators = new Map<string, Intl.Collator>();

/** Intl formatters are slow to build, so each locale keeps its own. */
export function dateFormat(
  locale: string | undefined,
  dateStyle?: 'medium',
  timeStyle?: 'short'
) {
  const key = `${locale}:${dateStyle}:${timeStyle}`;
  let format = dates.get(key);
  if (!format)
    dates.set(
      key,
      (format = new Intl.DateTimeFormat(locale, { dateStyle, timeStyle }))
    );
  return format;
}

export function relativeFormat(locale: string) {
  let format = relatives.get(locale);
  if (!format)
    relatives.set(
      locale,
      (format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }))
    );
  return format;
}

export function collator(locale?: string) {
  const key = locale ?? '';
  let format = collators.get(key);
  if (!format)
    collators.set(
      key,
      (format = new Intl.Collator(locale, {
        numeric: true,
        sensitivity: 'base',
      }))
    );
  return format;
}
