import katex from 'katex';
import type { ReactNode } from 'react';
import { equationOptions, maxLatexLength } from './equation-options.ts';
import { mathmlElements } from './mathml-elements.ts';

/** LaTeX to MathML, with the editor's own limits. Works on a server. */
export function renderMath(latex: string, inline: boolean): ReactNode {
  if (latex.length > maxLatexLength) return null;
  try {
    return mathmlElements(katex.renderToString(latex, equationOptions(inline)));
  } catch {
    return null;
  }
}
