import { mathCharacter } from './math-symbols.ts';

/** Words LaTeX sets upright by itself, with the right space around them. */
export const functions = new Set(
  'arccos arcsin arctan arg cos cosh cot coth csc deg det dim exp gcd hom inf ker lg lim liminf limsup ln log max min Pr sec sin sinh sup tan tanh'.split(
    ' '
  )
);

export const operators: Record<string, string> = {
  '∑': 'sum',
  '∏': 'prod',
  '∐': 'coprod',
  '∫': 'int',
  '∬': 'iint',
  '∭': 'iiint',
  '∮': 'oint',
  '⋃': 'bigcup',
  '⋂': 'bigcap',
  '⋁': 'bigvee',
  '⋀': 'bigwedge',
  '⨁': 'bigoplus',
  '⨂': 'bigotimes',
};

export const accents: Record<string, string> = {
  '\u0300': 'grave',
  '\u0301': 'acute',
  '\u0302': 'hat',
  '\u0303': 'tilde',
  '\u0304': 'bar',
  '\u0305': 'overline',
  '\u0306': 'breve',
  '\u0307': 'dot',
  '\u0308': 'ddot',
  '\u030a': 'mathring',
  '\u030c': 'check',
  '\u20d7': 'vec',
  '\u20d6': 'overleftarrow',
  '^': 'hat',
  '~': 'tilde',
  '¯': 'bar',
  '→': 'vec',
  '˙': 'dot',
  '¨': 'ddot',
  '\u20db': 'dddot',
  '\u20e1': 'overleftrightarrow',
};

export const groups: Record<string, string> = {
  '⏟': 'underbrace',
  '⏞': 'overbrace',
  '→': 'overrightarrow',
  '←': 'overleftarrow',
  '¯': 'overline',
  _: 'underline',
};

/** A single letter, digit or command needs no braces around it. */
const isSingle = (latex: string) => /^(?:[^\\{}^_\s]|\\[a-z]+)$/i.test(latex);

export const escapeText = (letter: string) =>
  ({
    '\\': '\\textbackslash ',
    '^': '\\textasciicircum ',
    '~': '\\textasciitilde ',
  })[letter] ?? '\\' + letter;

export const group = (latex: string) => `{${latex.trim()}}`;

/** What `^` and `_` can stand behind. */
export const base = (latex: string) =>
  isSingle(latex.trim()) ? latex.trim() : group(latex);

const delimiters: Record<string, string> = {
  '{': '\\{',
  '}': '\\}',
  '⌈': '\\lceil',
  '⌉': '\\rceil',
  '⌊': '\\lfloor',
  '⌋': '\\rfloor',
  '‖': '\\|',
  '∥': '\\|',
  '⟨': '\\langle',
  '〈': '\\langle',
  '\u2329': '\\langle',
  '⟩': '\\rangle',
  '〉': '\\rangle',
  '\u232a': '\\rangle',
};

/** A bracket that can grow, `.` for none, or null when LaTeX cannot grow it. */
const delimiter = (letter: string) => {
  if (!letter) return '.';
  if (/^[()[\]|/]$/.test(letter)) return letter;
  return Object.hasOwn(delimiters, letter) ? delimiters[letter] : null;
};

/** `x^2`, but `x^{10}`: only one letter or digit goes without braces. */
export const script = (mark: '^' | '_', latex: string) =>
  mark + (/^[a-z\d]$/i.test(latex.trim()) ? latex.trim() : group(latex));

/** A bracket that grows with what is in it. */
export function fence(
  side: 'left' | 'middle' | 'right',
  letter: string,
  unknown: Set<string>
): string {
  const found = delimiter(letter);
  if (found !== null)
    return `\\${side}${found}${/[a-z]$/.test(found) ? ' ' : ''}`;
  unknown.add(letter);
  const own = mathCharacter(letter);
  if (side === 'middle') return own;
  return side === 'left' ? own + '\\left.' : '\\right.' + own;
}
