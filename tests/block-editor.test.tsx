import { expect, test } from 'bun:test';
import { renderToString } from 'react-dom/server';
import {
  BlockEditor,
  type BlockKit,
  checkLists,
  codeBlocks,
  dividers,
  headings,
  images,
  links,
  lists,
  quotes,
  tables,
} from '../src/block-editor-entry.ts';
import { herouiEditorExtension } from '../src/editor.tsx';
import { fullEditor, nodeTypes } from './reader-editor.ts';

const all = {
  headings,
  quotes,
  lists,
  checkLists,
  links,
  codeBlocks,
  tables,
  images,
  dividers,
};

const html = (blocks: BlockKit[], readOnly = false) =>
  renderToString(<BlockEditor blocks={blocks} readOnly={readOnly} />);
const labels = (markup: string) =>
  [...markup.matchAll(/<button[^>]*aria-label="([^"]+)"/g)].map(
    ([, label]) => label
  );

test('the toolbar holds the imported blocks, in their order', () => {
  expect(labels(html([lists, headings])).slice(0, 5)).toEqual([
    'Bulleted list',
    'Numbered list',
    'Heading 1',
    'Heading 2',
    'Heading 3',
  ]);
  expect(labels(html([]))).toEqual([
    'Bold',
    'Italic',
    'Underline',
    'Strikethrough',
    'Inline code',
    'Undo',
    'Redo',
  ]);
  expect(labels(html(Object.values(all), true))).toEqual([]);
});

test('the toolbar keeps host labels and fills in missing ones in English', () => {
  const markup = renderToString(
    <BlockEditor
      blocks={[headings, lists, links]}
      messages={{ blocks: { h1: 'Title' }, commands: { link: 'Add URL' } }}
    />
  );
  expect(labels(markup)).toContain('Title');
  expect(labels(markup)).toContain('Add URL');
  expect(labels(markup)).toContain('Undo');
});

test('every block renders on a server, alone and together', () => {
  for (const block of Object.values(all))
    expect(html([block])).toContain('role="toolbar"');
  expect(html(Object.values(all))).toContain('role="toolbar"');
});

test('its nodes are the ones of the full editor, so documents fit both', () => {
  const full = nodeTypes([herouiEditorExtension]);
  for (const [name, block] of Object.entries(all)) {
    const own = nodeTypes(block.extensions ?? [], block.nodes);
    for (const [type, node] of own)
      expect({ name, type, same: full.get(type) === node }).toEqual({
        name,
        type,
        same: true,
      });
  }
});

test('the Markdown rules only need nodes their block brings', async () => {
  const editor = fullEditor();
  for (const [name, block] of Object.entries(all)) {
    const rules = (await block.markdown?.()) ?? [];
    expect({ name, rules: rules.length > 0 }).toEqual({ name, rules: true });
    for (const rule of rules)
      if ('dependencies' in rule)
        expect(editor.hasNodes(rule.dependencies)).toBe(true);
  }
});
