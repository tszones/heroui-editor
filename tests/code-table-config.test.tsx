import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Editor } from '../src/editor.tsx';
import { editorTheme } from '../src/theme.ts';

test('codeBlockWrap defaults on and can switch to horizontal scrolling', () => {
  const wrapped = renderToStaticMarkup(<Editor />);
  expect(wrapped).toContain('data-code-block-wrap="true"');
  expect(wrapped).not.toContain('whitespace-pre!');
  const unwrapped = renderToStaticMarkup(<Editor codeBlockWrap={false} />);
  expect(unwrapped).toContain('data-code-block-wrap="false"');
  expect(unwrapped).toContain('whitespace-pre!');
  expect(unwrapped).toContain('[overflow-wrap:normal]!');
});

test('code block theme defaults to wrapped scrollable source', () => {
  const classes = String(editorTheme.code);
  for (const token of [
    'heroui-code-block',
    'overflow-x-auto',
    'whitespace-pre-wrap',
    'wrap-anywhere',
    '[scrollbar-width:thin]',
  ])
    expect(classes).toContain(token);
});
