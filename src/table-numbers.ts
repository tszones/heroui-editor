/** A number in a cell, kept as whole units so decimals add up exactly. */
export interface CellNumber {
  units: bigint;
  decimals: number;
  grouped: boolean;
  prefix: string;
  suffix: string;
}

const pattern =
  /^(\()?\s*([-+−])?\s*([¥$€£₩₹]|[A-Z]{3}(?=\s))?\s*([-+−])?\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(%|元|万元|[¥$€£₩₹])?\s*(\))?$/;

/**
 * Reads `12,000`, `-3.5`, `$1,200.50` or `(300)`. Commas group thousands and a
 * dot starts the decimals. Anything else is text.
 */
export function readCellNumber(text: string): CellNumber | null {
  const value = text.normalize('NFKC').trim();
  const match = pattern.exec(value);
  if (!match) return null;
  const [, open, sign, prefix, innerSign, whole, fraction, suffix, close] =
    match;
  if (Boolean(open) !== Boolean(close) || (sign && innerSign)) return null;
  const digits = (fraction ?? '.').slice(1);
  const units = BigInt(whole.replaceAll(',', '') + digits);
  const mark = sign ?? innerSign;
  const negative = Boolean(open) || mark === '-' || mark === '−';
  return {
    units: negative ? -units : units,
    decimals: digits.length,
    grouped: whole.includes(','),
    prefix: prefix ?? '',
    suffix: suffix ?? '',
  };
}

const shared = (values: string[]) =>
  values.every((value) => value === values[0]) ? (values[0] ?? '') : '';

function format(units: bigint, decimals: number, grouped: boolean): string {
  const negative = units < 0n;
  const digits = String(negative ? -units : units).padStart(decimals + 1, '0');
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = decimals ? '.' + digits.slice(-decimals) : '';
  const text = grouped ? whole.replace(/\B(?=(\d{3})+$)/g, ',') : whole;
  return (negative ? '-' : '') + text + fraction;
}

/**
 * Adds the numbers of a column and skips every other cell. Percentages have no
 * meaningful sum, so they count as text here.
 */
export function sumCells(texts: readonly string[]): string | null {
  const numbers = texts
    .map(readCellNumber)
    .filter((value): value is CellNumber => value !== null)
    .filter(({ suffix }) => suffix !== '%');
  if (!numbers.length) return null;
  const decimals = Math.max(...numbers.map((value) => value.decimals));
  const units = numbers.reduce(
    (total, value) =>
      total + value.units * 10n ** BigInt(decimals - value.decimals),
    0n
  );
  // Follow the way the column writes thousands; short columns do not say.
  const large = numbers.some(
    ({ grouped, units: own, decimals: places }) =>
      !grouped && (own < 0n ? -own : own) >= 1000n * 10n ** BigInt(places)
  );
  const grouped = numbers.some((value) => value.grouped) || !large;
  const prefix = shared(numbers.map((value) => value.prefix));
  const suffix = shared(numbers.map((value) => value.suffix));
  const text = format(units, decimals, grouped);
  const signed = text.startsWith('-') ? ['-', text.slice(1)] : ['', text];
  const gap = prefix.length === 3 ? ' ' : '';
  return signed[0] + prefix + gap + signed[1] + suffix;
}

/** True when at least half of the filled cells are numbers. */
export function isNumberColumn(texts: readonly string[]): boolean {
  const filled = texts.filter((text) => text.trim() !== '');
  const numbers = filled.filter((text) => readCellNumber(text) !== null);
  return filled.length > 0 && numbers.length * 2 >= filled.length;
}
