import {
  type BundledLanguage,
  codeToTokens,
  type SpecialLanguage,
} from 'shiki';
import type { ExampleCode } from './example-types.ts';

/** Build-time Shiki highlighting shared by example sources and landing snippets. */
export async function highlightCode(
  code: string,
  lang: BundledLanguage | SpecialLanguage
): Promise<ExampleCode> {
  const { tokens } = await codeToTokens(code, {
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
