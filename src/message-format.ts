const plural = /\{(\w+), plural,((?:\s*(?:=\d+|\w+) \{[^{}]*\})+)\s*\}/g;
const rightToLeft = /^(ar|fa|he|ps|sd|ug|ur|yi)\b/;
const form = /(=\d+|\w+) \{([^{}]*)\}/g;

const numberFormats: Record<string, Intl.NumberFormat> = {};

export function numberFormat(locale: string): Intl.NumberFormat {
  return (numberFormats[locale] ??= new Intl.NumberFormat(locale));
}

/**
 * Fills a label. `{name}` takes a value. `{count, plural, one {# line} other
 * {# lines}}` picks the form the language uses for that number, and `#` is the
 * number. Numbers are written the way the language writes them.
 */
export function formatMessage(
  template: string,
  values: Record<string, string | number>,
  locale = 'en'
): string {
  const text = (value: string | number) => {
    if (typeof value === 'number') return numberFormat(locale).format(value);
    // Keeps the slashes of an address on their side in Arabic.
    return rightToLeft.test(locale) ? `\u2068${value}\u2069` : value;
  };
  return template
    .replace(plural, (whole, name: string, list: string) => {
      const count = values[name];
      if (typeof count !== 'number') return whole;
      const forms = new Map(
        [...list.matchAll(form)].map(([, key, label]) => [key, label])
      );
      const label =
        forms.get(`=${count}`) ??
        forms.get(new Intl.PluralRules(locale).select(count)) ??
        forms.get('other') ??
        '';
      return label.replaceAll('#', () => text(count));
    })
    .replace(/\{(\w+)\}/g, (whole, name: string) =>
      Object.hasOwn(values, name) ? text(values[name]) : whole
    );
}

/** A number with its noun. `plural` is a bare noun or a whole template. */
export function formatCount(
  count: number,
  singular: string,
  plural: string,
  locale?: string
): string {
  if (plural.includes('{')) return formatMessage(plural, { count }, locale);
  const noun = count === 1 ? singular : plural;
  return formatMessage(`{count} ${noun}`, { count }, locale);
}
