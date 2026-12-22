import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Framework, Frameworks } from '../site/components/docs/frameworks.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { missingContent } from '../site/lib/page-content-check.ts';

test('a page with the same words as its Markdown version passes', () => {
  const markdown =
    '# Save\n\n1. Read [the guide](https://a.test/docs/a.md).\n\n```ts\nsave<State>();\n```\n\n| 62 |\n| --- |\n| 62&nbsp;KB |\n';
  const html =
    '<h1>Save</h1><ol><li>Read <a href="/docs/a">the guide</a>.</li></ol><pre><span>save</span>&lt;State&gt;();</pre><td>62\u00a0KB</td>';
  expect(missingContent(markdown, html)).toEqual([]);
});

test('words that only the Markdown version has are reported', () => {
  expect(
    missingContent('First step\n\nSecond step', '<p>First step</p>')
  ).toEqual(['Second step']);
});

test('a link in a code block is compared as it is written', () => {
  const code = '[![Boats](/a.jpg "Harbour")](https://a.test/story)';
  const markdown = `\`\`\`md\n${code}\n\`\`\`\n\nSee [the guide](/docs/a).`;
  const rest = '<p>See <a href="/docs/a">the guide</a>.</p>';
  expect(missingContent(markdown, `<pre>${code}</pre>${rest}`)).toEqual([]);
  expect(missingContent(markdown, `<pre>Boats</pre>${rest}`)).toEqual([code]);
});

test('a link to the page itself stands for the tool that runs there', () => {
  const html =
    '<link rel="canonical" href="https://a.test/docs/a"/><button>Run</button>';
  const link = (path: string) => `[Try it here](https://a.test${path})`;
  expect(missingContent(link('/docs/a#tool'), html)).toEqual([]);
  expect(missingContent(link('/docs/b'), html)).toHaveLength(1);
});

test('the page holds the text of closed framework tabs', () => {
  const html = renderToStaticMarkup(
    <SiteI18nProvider locale="en" path="/docs/installation">
      <Frameworks>
        <Framework id="next" label="Next.js">
          Open the Next project
        </Framework>
        <Framework id="vite" label="Vite">
          Open the Vite project
        </Framework>
      </Frameworks>
    </SiteI18nProvider>
  );
  expect(
    missingContent('Open the Next project\nOpen the Vite project', html)
  ).toEqual([]);
});
