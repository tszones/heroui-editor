import { describe, expect, test } from 'bun:test';
import { highlightCode } from '../site/lib/highlight.ts';
import { landingSnippets } from '../site/lib/landing-code.ts';

describe('landing code snippets', () => {
  test('build-time highlighting emits light and dark token styles', async () => {
    const highlighted = await highlightCode(landingSnippets.usage.code, 'tsx');
    const tokens = highlighted.lines.flatMap((line) => line.tokens);
    expect(tokens.length).toBeGreaterThan(10);
    expect(tokens.some((token) => token.light && token.dark)).toBe(true);
  });

  test('every landing snippet highlights with its configured language', async () => {
    const entries = await Promise.all(
      Object.values(landingSnippets).map(async (snippet) => ({
        code: snippet.code,
        highlighted: await highlightCode(snippet.code, snippet.lang),
      }))
    );
    for (const { code, highlighted } of entries) {
      expect(highlighted.code).toBe(code);
      expect(highlighted.lines.length).toBeGreaterThan(0);
      expect(
        highlighted.lines.some((line) =>
          line.tokens.some((token) => token.light || token.dark)
        )
      ).toBe(true);
    }
  });
});
