import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  defaultEditorVariants,
  Editor,
  EditorSelectionToolbar,
  editorTheme,
  resolveEditorVariants,
} from '../src/index.ts';

const css = readFileSync(
  join(import.meta.dir, '../src/editor-variants.css'),
  'utf8'
);

test('unknown variant values fall back per group', () => {
  expect(resolveEditorVariants(undefined)).toEqual(defaultEditorVariants);
  expect(resolveEditorVariants(null)).toEqual(defaultEditorVariants);
  expect(resolveEditorVariants([])).toEqual(defaultEditorVariants);
  expect(
    resolveEditorVariants({
      table: 'grid' as 'default',
      selectionToolbar: 'bubble' as 'default',
      heading: '' as 'default',
      slashMenu: 'wide' as 'default',
    })
  ).toEqual(defaultEditorVariants);
  expect(resolveEditorVariants({ table: 'striped' })).toEqual({
    ...defaultEditorVariants,
    table: 'striped',
  });
});

test('the default editor marks every variant group as default', () => {
  const html = renderToStaticMarkup(
    <Editor>
      <EditorSelectionToolbar />
    </Editor>
  );
  expect(html).toContain('data-editor-variant-table="default"');
  expect(html).toContain('data-editor-variant-heading="default"');
  expect(html).toContain('data-editor-variant-floating-toolbar="default"');
  expect(html).toContain('data-editor-variant-slash-menu="default"');
  const toolbar = html.match(
    /<div[^>]*data-editor-floating-toolbar=""[^>]*>/
  )?.[0];
  expect(toolbar).toContain('data-editor-variant-floating-toolbar="default"');
  expect(toolbar).toContain('rounded-xl');
  expect(String(editorTheme.tableScrollableWrapper)).toContain(
    'heroui-editor-table'
  );
});

test('combined variants are reflected and illegal values do not leak', () => {
  const html = renderToStaticMarkup(
    <Editor
      variants={{
        table: 'card',
        selectionToolbar: 'pill',
        heading: 'editorial',
        slashMenu: 'spacious',
      }}
    >
      <EditorSelectionToolbar />
    </Editor>
  );
  expect(html).toContain('data-editor-variant-table="card"');
  expect(html).toContain('data-editor-variant-heading="editorial"');
  expect(html).toContain('data-editor-variant-slash-menu="spacious"');
  const toolbar = html.match(
    /<div[^>]*data-editor-floating-toolbar=""[^>]*>/
  )?.[0];
  expect(toolbar).toContain('data-editor-variant-floating-toolbar="pill"');

  const fallback = renderToStaticMarkup(
    <Editor
      readOnly
      selectionToolbar={false}
      variants={{
        table: 'minimal',
        selectionToolbar: 'nope' as 'minimal',
        heading: 'compact',
        slashMenu: 'compact',
      }}
    />
  );
  expect(fallback).toContain('data-editor-variant-table="minimal"');
  expect(fallback).toContain('data-editor-variant-floating-toolbar="default"');
  expect(fallback).toContain('data-editor-variant-heading="compact"');
  expect(fallback).toContain('data-editor-variant-slash-menu="compact"');
  expect(fallback).not.toContain('data-editor-floating-toolbar');
});

test('variant CSS uses theme tokens for every non-default treatment', () => {
  for (const name of ['striped', 'minimal', 'card']) {
    expect(css).toContain(`[data-editor-variant-table="${name}"]`);
  }
  for (const name of ['pill', 'minimal']) {
    expect(css).toContain(`[data-editor-variant-floating-toolbar="${name}"]`);
  }
  for (const name of ['editorial', 'compact']) {
    expect(css).toContain(`[data-editor-variant-heading="${name}"]`);
  }
  for (const name of ['compact', 'spacious']) {
    expect(css).toContain(`[data-editor-variant-slash-menu="${name}"]`);
  }
  expect(css).toContain(
    '[data-editor-floating-toolbar][data-editor-variant-floating-toolbar="pill"]'
  );
  expect(css).toContain(
    '[data-editor-slash-menu][data-editor-variant-slash-menu="compact"]'
  );
  expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  expect(css).not.toMatch(/\b(?:rgb|hsl|oklch|lab|lch|hwb)a?\(/);
});
