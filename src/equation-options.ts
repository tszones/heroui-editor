/** Longer sources are shown as text; KaTeX would block the page on them. */
export const maxLatexLength = 4096;

/** MathML needs no second font or stylesheet. `trust` keeps links and HTML out. */
export function equationOptions(inline: boolean) {
  return {
    displayMode: !inline,
    output: 'mathml',
    trust: false,
    throwOnError: true,
    maxExpand: 500,
    maxSize: 24,
    strict: 'ignore',
  } as const;
}
