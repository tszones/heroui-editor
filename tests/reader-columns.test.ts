import { expect, test } from 'bun:test';
import {
  documentOf,
  type Json,
  p,
  region,
} from '../site/reader/json-blocks.ts';
import { renderDocumentHtml } from '../src/reader.tsx';
import { editorTheme } from '../src/theme.ts';

const html = (block: Json) => renderDocumentHtml(documentOf(block));

test('columns look the same as in the editor, whatever their number', () => {
  const names = ['A', 'B', 'C', 'D', 'E'];
  const lane = (name: string) => [p(name)];
  for (const layout of ['columns', 'sideBySide'] as const) {
    const shown = html(region(layout, ...names.map(lane)));
    expect(shown).toContain(`<div class="${editorTheme[layout]}">`);
    expect(shown.match(/<div class="min-w-0/g)).toHaveLength(names.length);
  }
  expect(html(region('sideBySide', lane('A'), lane('B')))).not.toContain(
    'border'
  );
});
