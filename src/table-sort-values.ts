import { collator, dateFormat } from './intl-formats.ts';
import { type CellNumber, readCellNumber } from './table-numbers.ts';

/** What a cell counts as when a column is sorted. */
type SortValue =
  | { kind: 'number'; value: CellNumber }
  /** Seconds, on a calendar of equal months. Enough to put dates in order. */
  | { kind: 'date'; value: number }
  | { kind: 'text'; value: string }
  | { kind: 'blank' };

const time =
  '(?:[T,\\s]\\s*)?(\\d{1,2})[::](\\d{2})(?:[::](\\d{2})(?:\\.\\d+)?)?\\s*([ap]\\.?m\\.?)?(?:Z|[+-]\\d{2}:?\\d{2})?';
const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const name = '([a-z]{3,9})\\.?';
const whole = (source: string) => new RegExp(`^${source}$`, 'i');

const timeOnly = whole(time);
/** Each pattern names its parts in the order they are written. */
const patterns: readonly (readonly [RegExp, string])[] = [
  [whole(`(\\d{4})[-/.年](\\d{1,2})[-/.月](\\d{1,2})日?(?:${time})?`), 'ymd'],
  [whole('(\\d{4})[-/年](\\d{1,2})月?'), 'ym'],
  [whole(`(\\d{1,2})月(\\d{1,2})日?(?:${time})?`), 'md'],
  [whole(`(\\d{1,2})\\.(\\d{1,2})\\.(\\d{4}|\\d{2})(?:${time})?`), 'dmy'],
  [whole(`(\\d{1,2})[-/](\\d{1,2})[-/](\\d{4}|\\d{2})(?:${time})?`), '??y'],
  [whole('(\\d{1,2})/(\\d{1,2})'), '??'],
  [whole(`${name}\\s+(\\d{1,2}),?\\s+(\\d{4})(?:${time})?`), 'mdy'],
  [whole(`(\\d{1,2})\\s+${name},?\\s+(\\d{4})(?:${time})?`), 'dmy'],
  [whole(`${name}\\s+(\\d{4})`), 'my'],
  [whole(`${name}\\s+(\\d{1,2})`), 'md'],
  [whole(`(\\d{1,2})\\s+${name}`), 'dm'],
];

function seconds(
  hours = '0',
  minutes = '0',
  rest = '0',
  half = ''
): number | null {
  const isAfternoon = /^p/i.test(half);
  const hour = half ? (Number(hours) % 12) + (isAfternoon ? 12 : 0) : +hours;
  if (hour > 24 || +minutes > 59 || +rest > 59) return null;
  return hour * 3600 + +minutes * 60 + +rest;
}

const monthNameFormat = new Intl.DateTimeFormat('en', { month: 'long' });

function readMonth(text: string): number {
  if (/^\d+$/.test(text)) return Number(text);
  const month = months.indexOf(text.slice(0, 3).toLowerCase());
  const full = monthNameFormat.format(
    new Date(2000, Math.max(month, 0), 1)
  );
  const isMonth = full.toLowerCase().startsWith(text.toLowerCase());
  return month >= 0 && (isMonth || /^sept$/i.test(text)) ? month + 1 : 0;
}

function readDate(text: string, dayFirst: boolean): number | null {
  const own = timeOnly.exec(text);
  if (own) return seconds(own[1], own[2], own[3], own[4]);
  for (const [pattern, written] of patterns) {
    const match = pattern.exec(text);
    if (!match) continue;
    const order = written.replace('??', dayFirst ? 'dm' : 'md');
    const part = (letter: string, missing: string) =>
      order.includes(letter) ? match[order.indexOf(letter) + 1] : missing;
    const year = part('y', '0');
    const month = readMonth(part('m', '1'));
    const day = Number(part('d', '1'));
    const clock = seconds(...match.slice(order.length + 1));
    if (month < 1 || month > 12 || day < 1 || day > 31 || clock === null)
      continue;
    // A year with two digits, as spreadsheets read it.
    const short = year.length === 2 ? (+year < 30 ? 2000 : 1900) : 0;
    return (((+year + short) * 12 + month) * 31 + day) * 86400 + clock;
  }
  return null;
}

const twoParts = /^(\d{1,2})[-/](\d{1,2})(?:[-/]\d{2,4})?(?:\D.*)?$/;

/** `3/4` is one of two days. A `13` in the column tells, or else the language. */
function isDayFirst(texts: readonly string[], locale?: string): boolean {
  for (const text of texts) {
    const [, first, second] = twoParts.exec(text) ?? [];
    if (Number(first) > 12) return true;
    if (Number(second) > 12) return false;
  }
  const parts = dateFormat(locale).formatToParts(0);
  const place = (type: string) => parts.findIndex((part) => part.type === type);
  return place('day') < place('month');
}

function readValues(texts: readonly string[], locale?: string): SortValue[] {
  const values = texts.map((text) => text.normalize('NFKC').trim());
  const dayFirst = isDayFirst(values, locale);
  return values.map((text) => {
    if (!text) return { kind: 'blank' };
    const number = readCellNumber(text);
    if (number) return { kind: 'number', value: number };
    const date = readDate(text, dayFirst);
    if (date !== null) return { kind: 'date', value: date };
    return { kind: 'text', value: text };
  });
}

/** Compared as whole units, so long numbers and decimals stay exact. */
function compareNumbers(a: CellNumber, b: CellNumber): number {
  const places = (value: CellNumber) =>
    value.decimals + (value.suffix === '%' ? 2 : 0);
  const left = a.units * 10n ** BigInt(places(b));
  const right = b.units * 10n ** BigInt(places(a));
  return left < right ? -1 : left > right ? 1 : 0;
}

const kinds = ['number', 'date', 'text', 'blank'];

/**
 * The positions of the texts in ascending or descending order. Equal ones keep
 * their order, and empty ones come last either way.
 */
export function sortTexts(
  texts: readonly string[],
  descending: boolean,
  locale?: string
): number[] {
  const values = readValues(texts, locale);
  const { compare } = collator(locale);
  const order = (a: SortValue, b: SortValue): number => {
    if (a.kind === 'number' && b.kind === 'number')
      return compareNumbers(a.value, b.value);
    if (a.kind === 'date' && b.kind === 'date') return a.value - b.value;
    if (a.kind === 'text' && b.kind === 'text')
      return compare(a.value, b.value);
    return kinds.indexOf(a.kind) - kinds.indexOf(b.kind);
  };
  return values
    .map((_, index) => index)
    .sort((left, right) => {
      const [a, b] = [values[left], values[right]];
      const isBlank = a.kind === 'blank' || b.kind === 'blank';
      return order(a, b) * (descending && !isBlank ? -1 : 1);
    });
}
