import {
  type BundledLanguage,
  codeToTokens,
  type SpecialLanguage,
} from 'shiki';
import type { ExampleCode } from './example-types.ts';

/**
 * Shiki stops after 500 ms on one line and leaves the rest plain. On a busy
 * machine the written page and the app would then disagree about the colors.
 */
export const noTimeLimit = { tokenizeTimeLimit: 0 };

/** Build-time Shiki highlighting shared by example sources and landing snippets. */
export async function highlightCode(
  code: string,
  lang: BundledLanguage | SpecialLanguage
): Promise<ExampleCode> {
  const { tokens } = await codeToTokens(code, {
    ...noTimeLimit,
    lang,
    themes: {
      light: 'github-light-high-contrast',
      dark: 'github-dark-high-contrast',
    },
    defaultColor: false,
  });
  const lines = tokens.map((line, index) => ({
    number: index + 1,
    tokens: line.map((token) => ({
      offset: token.offset,
      content: token.content,
      light: token.htmlStyle?.['--shiki-light'],
      dark: token.htmlStyle?.['--shiki-dark'],
    })),
  }));
  return { code, lines };
}
