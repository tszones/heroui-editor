const greek =
  'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho varsigma sigma tau upsilon phi chi psi omega'.split(
    ' '
  );
const capitals: Record<string, string> = {
  Γ: 'Gamma',
  Δ: 'Delta',
  Θ: 'Theta',
  Λ: 'Lambda',
  Ξ: 'Xi',
  Π: 'Pi',
  Σ: 'Sigma',
  Υ: 'Upsilon',
  Φ: 'Phi',
  Ψ: 'Psi',
  Ω: 'Omega',
};

const names: Record<string, string> = {
  ...capitals,
  ...Object.fromEntries(
    greek.map((name, index) => [String.fromCharCode(0x3b1 + index), name])
  ),
  ο: 'mathrm{o}',
  ϵ: 'epsilon',
  ε: 'varepsilon',
  ϕ: 'phi',
  φ: 'varphi',
  ϑ: 'vartheta',
  ϖ: 'varpi',
  ϱ: 'varrho',
  '×': 'times',
  '÷': 'div',
  '±': 'pm',
  '∓': 'mp',
  '⋅': 'cdot',
  '·': 'cdot',
  '∘': 'circ',
  '∗': 'ast',
  '•': 'bullet',
  '≤': 'le',
  '≥': 'ge',
  '≠': 'ne',
  '≈': 'approx',
  '≡': 'equiv',
  '∼': 'sim',
  '≃': 'simeq',
  '≅': 'cong',
  '∝': 'propto',
  '≪': 'll',
  '≫': 'gg',
  '∈': 'in',
  '∉': 'notin',
  '∋': 'ni',
  '⊂': 'subset',
  '⊆': 'subseteq',
  '⊃': 'supset',
  '⊇': 'supseteq',
  '∪': 'cup',
  '∩': 'cap',
  '∅': 'emptyset',
  '∖': 'setminus',
  '∀': 'forall',
  '∃': 'exists',
  '¬': 'neg',
  '∧': 'land',
  '∨': 'lor',
  '⊕': 'oplus',
  '⊗': 'otimes',
  '⊥': 'perp',
  '∥': 'parallel',
  '∣': 'mid',
  '∠': 'angle',
  '△': 'triangle',
  '∴': 'therefore',
  '∵': 'because',
  '→': 'to',
  '←': 'leftarrow',
  '↔': 'leftrightarrow',
  '⇒': 'Rightarrow',
  '⇐': 'Leftarrow',
  '⇔': 'Leftrightarrow',
  '↦': 'mapsto',
  '↑': 'uparrow',
  '↓': 'downarrow',
  '⟶': 'longrightarrow',
  '⟹': 'Longrightarrow',
  '∞': 'infty',
  '∂': 'partial',
  '∇': 'nabla',
  ℏ: 'hbar',
  ℓ: 'ell',
  ℜ: 'Re',
  ℑ: 'Im',
  ℵ: 'aleph',
  ℘: 'wp',
  ℝ: 'mathbb{R}',
  ℕ: 'mathbb{N}',
  ℤ: 'mathbb{Z}',
  ℚ: 'mathbb{Q}',
  ℂ: 'mathbb{C}',
  ℙ: 'mathbb{P}',
  '…': 'ldots',
  '⋯': 'cdots',
  '⋮': 'vdots',
  '⋱': 'ddots',
  '′': 'prime',
  '″': 'prime\\prime',
  '°': 'degree',
  '√': 'surd',
  '−': '',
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
  '⟨': 'langle',
  '⟩': 'rangle',
  '〈': 'langle',
  '〉': 'rangle',
  '⌈': 'lceil',
  '⌉': 'rceil',
  '⌊': 'lfloor',
  '⌋': 'rfloor',
  '‖': '|',
  '{': '{',
  '}': '}',
  '%': '%',
  '#': '#',
  '&': '&',
  _: '_',
  $: '$',
};

/** Invisible characters that only tell a formula editor what belongs together. */
const invisible = /[\u200b\u2061-\u2064]/;

/** One character as LaTeX. `\alpha` needs a space before a letter. */
export function mathCharacter(letter: string): string {
  if (letter === '−') return '-';
  if (letter === '\\') return '\\backslash ';
  if (letter === '^') return '\\hat{}';
  if (letter === '~') return '\\sim ';
  if (/\s/.test(letter)) return ' ';
  if (invisible.test(letter)) return '';
  const name = Object.hasOwn(names, letter) ? names[letter] : undefined;
  if (name === undefined) return letter;
  return '\\' + name + (/[a-z]$/i.test(name) ? ' ' : '');
}

/** The styled letters of the mathematical block: 𝑥 is x, 𝐱 is bold. */
const alphabets: [first: number, wrap: string][] = [
  [0x1d400, 'mathbf'],
  [0x1d434, ''],
  [0x1d468, 'boldsymbol'],
  [0x1d49c, 'mathcal'],
  [0x1d4d0, 'mathcal'],
  [0x1d504, 'mathfrak'],
  [0x1d538, 'mathbb'],
  [0x1d56c, 'mathfrak'],
  [0x1d5a0, 'mathsf'],
  [0x1d5d4, 'mathsf'],
  [0x1d608, 'mathsf'],
  [0x1d63c, 'mathsf'],
  [0x1d670, 'mathtt'],
];

/** The plain letter behind a styled one, and the command that styles it. */
export function plainLetter(
  letter: string
): { letter: string; wrap: string } | null {
  const code = letter.codePointAt(0) ?? 0;
  if (letter === 'ℎ') return { letter: 'h', wrap: '' };
  if (code < 0x1d400 || code > 0x1d7ff) return null;
  if (code >= 0x1d7ce)
    return { letter: String((code - 0x1d7ce) % 10), wrap: 'mathbf' };
  if (code >= 0x1d6a8) return null;
  const alphabet = alphabets.findLast(([first]) => code >= first);
  if (!alphabet) return null;
  const at = code - alphabet[0];
  return {
    letter: String.fromCharCode(at < 26 ? 65 + at : 71 + at),
    wrap: alphabet[1],
  };
}

/** A run of letters and signs as LaTeX. */
export function mathWords(words: string): string {
  // Letters LaTeX has no math font for are text, also inside a formula.
  return words
    .split(/([\u0400-\u04ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]+)/)
    .map((part, index) =>
      index % 2
        ? `\\text{${part}}`
        : Array.from(part, (letter) => {
            const plain = plainLetter(letter);
            if (!plain) return mathCharacter(letter);
            return plain.wrap
              ? `\\${plain.wrap}{${plain.letter}}`
              : plain.letter;
          }).join('')
    )
    .join('');
}
