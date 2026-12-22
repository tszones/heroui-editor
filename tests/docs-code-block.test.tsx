import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { CodeBlock } from '../site/components/code-block.tsx';

const styles = readFileSync(
  new URL('../site/docs-code.css', import.meta.url),
  'utf8'
);

function declarations(selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const block = styles.match(new RegExp(`${escaped}\\s*\\{([^}]+)\\}`))?.[1];
  expect(block).toBeDefined();
  return Object.fromEntries(
    (block ?? '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split(';')
      .filter((rule) => rule.includes(':'))
      .map((rule) => rule.split(':').map((part) => part.trim()))
  );
}

test('code cards override max-content sizing with a bounded scroll viewport', () => {
  // These unlayered rules must override the shared source panel's layered
  // max-content pre. DOM emulators cannot verify real scroll geometry.
  const pre = declarations('.docs-code-card pre');
  expect(pre.width).toBe('100%');
  expect(pre['min-width']).toBe('0');
  expect(pre['max-width']).toBe('100%');
  expect(pre['box-sizing']).toBe('border-box');
  expect(pre.overflow).toBe('auto');
  const card = declarations('.docs-code-card');
  expect(card['min-width']).toBe('0');
  expect(card['max-width']).toBe('100%');
});

test('copy controls occupy a separate gutter outside the scrolling text column', () => {
  const card = declarations('.docs-code-card');
  expect(card.display).toBe('grid');
  expect(card['grid-template-columns']).toBe('minmax(0, 1fr) 40px');
  expect(declarations('.docs-code-card pre')['grid-column']).toBe('1');
  expect(declarations('.docs-code-card .docs-code-copy').position).toBe(
    'absolute'
  );
  const html = renderToStaticMarkup(
    <CodeBlock>
      <code>bun add heroui-editor</code>
    </CodeBlock>
  );
  expect(html).toContain('aria-label="Copy code"');
  const code = html.match(/<pre\b[^>]*>([\s\S]*?)<\/pre>/)?.[1];
  expect(code).toBe('<code>bun add heroui-editor</code>');
});

test('the keyboard scroll region preserves copy text and MDX attributes', () => {
  const source = [
    'import { Editor, type EditorProps } from "heroui-editor";',
    `\tconst props = { placeholder: "${'long text '.repeat(60)}" };`,
    '  <Editor {...props} />',
    '',
  ].join('\n');
  const html = renderToStaticMarkup(
    <CodeBlock className="shiki" data-language="tsx">
      <code>{source}</code>
    </CodeBlock>
  );
  const [, attributes, content] =
    html.match(/<pre\b([^>]*)>([\s\S]*?)<\/pre>/) ?? [];
  expect(attributes).toContain('tabindex="0"');
  expect(attributes).toContain('role="region"');
  expect(attributes).toContain('aria-label="Code example"');
  expect(attributes).toContain('shiki');
  expect(attributes).toContain('data-language="tsx"');
  expect(content).toBe(renderToStaticMarkup(<code>{source}</code>));
});
