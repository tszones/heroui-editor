/** Letters of Word's symbol fonts, by their code in the font. */
const wingdings: Record<number, string> = {
  70: '☞',
  74: '☺',
  76: '☹',
  108: '●',
  110: '■',
  111: '☐',
  113: '❑',
  115: '⬧',
  116: '⧫',
  117: '◆',
  118: '❖',
  119: '⬥',
  159: '•',
  161: '○',
  167: '▪',
  168: '☐',
  171: '★',
  216: '➢',
  223: '←',
  224: '→',
  225: '↑',
  226: '↓',
  232: '➔',
  240: '⇨',
  251: '✘',
  252: '✔',
  253: '☒',
  254: '☑',
};
const wingdings2: Record<number, string> = {
  79: '✗',
  80: '✓',
  81: '☒',
  82: '☑',
  83: '☒',
  84: '☒',
  151: '●',
  162: '■',
  163: '☐',
};
const symbols: Record<number, string> = {
  45: '−',
  162: '′',
  163: '≤',
  165: '∞',
  171: '↔',
  172: '←',
  173: '↑',
  174: '→',
  175: '↓',
  176: '°',
  177: '±',
  178: '″',
  179: '≥',
  180: '×',
  181: '∝',
  182: '∂',
  183: '•',
  184: '÷',
  185: '≠',
  186: '≡',
  187: '≈',
  197: '⊕',
  198: '∅',
  199: '∩',
  200: '∪',
  206: '∈',
  208: '∠',
  209: '∇',
  213: '∏',
  214: '√',
  215: '⋅',
  222: '⇒',
  219: '⇔',
  229: '∑',
  242: '∫',
};
const greek = {
  upper: 'ΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ',
  lower: 'αβχδεφγηιϕκλμνοπθρστυϖωξψζ',
};

/** The Unicode character for a letter in Symbol or Wingdings. */
export function symbolOf(font: string, code: number): string | null {
  const letter = code & 0xff;
  if (/^wingdings$/i.test(font)) return wingdings[letter] ?? null;
  if (/^wingdings 2$/i.test(font)) return wingdings2[letter] ?? null;
  if (!/^symbol$/i.test(font)) return null;
  if (letter >= 0x41 && letter <= 0x5a) return greek.upper[letter - 0x41];
  if (letter >= 0x61 && letter <= 0x7a) return greek.lower[letter - 0x61];
  if (letter >= 0x20 && letter < 0x40 && letter !== 0x2d)
    return String.fromCharCode(letter);
  return symbols[letter] ?? null;
}

export const isSymbolFont = (font: string | undefined): font is string =>
  /^(?:symbol|wingdings(?: [23])?)$/i.test(font ?? '');

export const isMonospaced = (font: string | undefined) =>
  /\bmono\b|^(?:courier|consolas|menlo|monaco|lucida console|cascadia|fira code|source code|andale mono|sf mono|等距更纱|sarasa)/i.test(
    font ?? ''
  );
