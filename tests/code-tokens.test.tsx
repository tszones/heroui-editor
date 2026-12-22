import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { codeToHast, codeToHtml } from 'shiki';
import { CodeTokens } from '../site/components/code-tokens.tsx';
import { rehypeCodeTokens } from '../site/lib/rehype-code-tokens.ts';
import type { HastNode } from '../site/lib/rehype-heading-ids.ts';

const themes = {
  light: 'github-light-high-contrast',
  dark: 'github-dark-high-contrast',
};

/** Shiki and React escape the same signs in different ways. */
const plain = (html: string) =>
  html
    .replace(/&(?:lt|#x3C);/g, '<')
    .replace(/&(?:quot|#x22);/g, '"')
    .replace(/&(?:gt|#x3E);/g, '>')
    .replace(/&(?:#x27|#39);/g, "'")
    .replace(/&(?:amp|#x26);/g, '&');

test.each([
  ['tsx', 'const a = <b title="x&y">{`"$1"`}</b>;\n\n\n  // \\ 中文 </script>'],
  ['md', "**bold** _slanted_ [link](https://a.test) it's"],
  ['text', 'no language\n  here'],
])('packed code gives the markup of Shiki: %s', async (lang, code) => {
  const options = { lang, themes, defaultColor: false } as const;
  const tree = (await codeToHast(code, options)) as HastNode;
  rehypeCodeTokens()(tree);
  const [packed] = tree.children?.[0].children?.[0].children ?? [];
  expect(packed.name).toBe('CodeTokens');
  const shown = renderToStaticMarkup(
    <CodeTokens code={packed.attributes?.[0].value ?? ''} />
  );
  const html = await codeToHtml(code, options);
  expect(plain(shown)).toBe(
    plain(html.replace(/^.*?<code>|<\/code>.*$/gs, ''))
  );
});

test('other code blocks stay as they are', () => {
  const tree = (): HastNode => ({
    type: 'root',
    children: [
      {
        type: 'element',
        tagName: 'pre',
        children: [
          {
            type: 'element',
            tagName: 'code',
            children: [{ type: 'text', value: 'plain' }],
          },
        ],
      },
    ],
  });
  const same = tree();
  rehypeCodeTokens()(same);
  expect(same).toEqual(tree());
});
