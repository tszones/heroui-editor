import type { ListNumbering } from '../list-number-style.ts';
import { pick } from './xml.ts';

const romans: [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

function roman(value: number): string {
  let rest = value;
  let out = '';
  for (const [size, letters] of romans)
    for (; rest >= size; rest -= size) out += letters;
  return out;
}

/** A to Z, then AA, BB: Word repeats the letter. */
const letters = (value: number) =>
  String.fromCharCode(65 + ((value - 1) % 26)).repeat(Math.ceil(value / 26));

const plainDigits = '零一二三四五六七八九';
const formalDigits = '零壹贰叁肆伍陆柒捌玖';

/** Chinese counting up to 9999, which no list outgrows. */
function chinese(value: number, digits: string, units: string): string {
  if (value > 9999) return String(value);
  let out = '';
  let skipped = false;
  for (let place = 3; place >= 0; place--) {
    const digit = Math.floor(value / 10 ** place) % 10;
    if (!digit) {
      skipped = out !== '';
      continue;
    }
    out += (skipped ? digits[0] : '') + digits[digit];
    if (place) out += units[place - 1];
    skipped = false;
  }
  return digits === plainDigits ? out.replace(/^一十/, '十') : out;
}

const each = (value: number, digits: string) =>
  Array.from(String(value), (digit) => digits[Number(digit)]).join('');

const formats: Record<string, (value: number) => string> = {
  none: () => '',
  bullet: () => '',
  decimalZero: (value) => String(value).padStart(2, '0'),
  upperRoman: roman,
  lowerRoman: (value) => roman(value).toLowerCase(),
  upperLetter: letters,
  lowerLetter: (value) => letters(value).toLowerCase(),
  decimalEnclosedCircle: (value) =>
    value <= 20 ? String.fromCharCode(0x245f + value) : String(value),
  decimalFullWidth: (value) => each(value, '０１２３４５６７８９'),
  chineseCounting: (value) => chinese(value, plainDigits, '十百千'),
  chineseCountingThousand: (value) => chinese(value, plainDigits, '十百千'),
  japaneseCounting: (value) => chinese(value, plainDigits, '十百千'),
  ideographDigital: (value) => each(value, '〇一二三四五六七八九'),
  chineseLegalSimplified: (value) => chinese(value, formalDigits, '拾佰仟'),
};
formats.decimalEnclosedCircleChinese = formats.decimalEnclosedCircle;
formats.taiwaneseCountingThousand = formats.chineseCounting;
formats.japaneseDigitalTenThousand = formats.ideographDigital;

/** The number as Word writes it. Formats we do not know become 1, 2, 3. */
export function formatNumber(format: string, value: number): string {
  if (value < 1 || value > 20_000) return String(value);
  return (Object.hasOwn(formats, format) ? formats[format] : String)(value);
}

/** The formats a list can number itself with. */
const listFormats: Record<string, ListNumbering | undefined> = {
  decimal: '1',
  lowerLetter: 'a',
  upperLetter: 'A',
  lowerRoman: 'i',
  upperRoman: 'I',
  chineseCounting: '一',
  chineseCountingThousand: '一',
  japaneseCounting: '一',
  taiwaneseCountingThousand: '一',
};

/** `(1)` and `（1）`, as Word writes what is around the number. */
export const listStyle = (
  format: string,
  label: string
): ListNumbering | undefined =>
  format === 'decimal' && /^[(（]\d+[)）]$/.test(label.trim())
    ? '(1)'
    : pick(listFormats, format);
