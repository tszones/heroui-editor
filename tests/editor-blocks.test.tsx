import { expect, spyOn, test } from 'bun:test';
import { $createCodeNode } from '@lexical/code';
import { $createListItemNode, $createListNode } from '@lexical/list';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { INSERT_HORIZONTAL_RULE_COMMAND } from '@lexical/react/LexicalHorizontalRuleNode';
import { $createHeadingNode, $createQuoteNode } from '@lexical/rich-text';
import { $createTableNodeWithDimensions } from '@lexical/table';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { renderToString } from 'react-dom/server';
import { type BlockId, blockIds } from '../src/block-access.ts';
import { blockSpecs } from '../src/block-registry.ts';
import { supportsBlock } from '../src/block-support.ts';
import { setBlockType } from '../src/block-type-command.ts';
import { $createCalloutNode } from '../src/callout-node.ts';
import { $createCodeGroupNode } from '../src/code-group-node.ts';
import { exportMarkdown, importMarkdown } from '../src/document-io.ts';
import { Editor, type EditorProps } from '../src/editor.tsx';
import { acceptsFiles, fileItems } from '../src/file-commands.ts';
import { $createFileNode } from '../src/file-node.tsx';
import { headingTransformer } from '../src/heading-markdown.ts';
import { $createImageNode } from '../src/image-node.tsx';
import { insertActions } from '../src/insert-actions.ts';
import { typingRules } from '../src/markdown-limits.ts';
import { slashItems } from '../src/slash-menu-items.ts';
import { $createVideoNode } from '../src/video-node.tsx';
import { loadWriting } from '../src/writing-on-demand.tsx';

await loadWriting();

const comment: BlockId[] = ['bullet', 'quote'];

function setup(props: EditorProps) {
  const instances: LexicalEditor[] = [];
  function Capture() {
    instances.push(useLexicalComposerContext()[0]);
    return null;
  }
  const html = renderToString(
    <Editor {...props}>
      <Capture />
    </Editor>
  );
  const [editor] = instances;
  // Commit without a page, so the earlier document is there to compare with.
  editor._headless = true;
  editor.update(() => $getRoot().markDirty(), { discrete: true });
  return { editor, html };
}

function insert(editor: LexicalEditor, create: () => LexicalNode[]) {
  editor.update(
    () =>
      $getRoot()
        .clear()
        .append(...create()),
    { discrete: true }
  );
}

function types(editor: LexicalEditor) {
  return editor.read(() =>
    $getRoot()
      .getChildren()
      .map((node) => node.getType())
  );
}

const text = (value: string) => $createTextNode(value);

test('a new heading becomes text and keeps its formatting', () => {
  const { editor } = setup({ blocks: comment });
  insert(editor, () => [
    $createHeadingNode('h2').append(
      text('Launch '),
      text('today').toggleFormat('bold')
    ),
  ]);
  expect(types(editor)).toEqual(['paragraph']);
  expect(exportMarkdown(editor)).toBe('Launch **today**');
});

test('a table keeps each row on one line, and a picture without a text goes away', () => {
  const { editor } = setup({ blocks: comment });
  insert(editor, () => {
    const table = $createTableNodeWithDimensions(2, 2, false);
    for (const [i, row] of table.getChildren().entries())
      if ($isElementNode(row))
        for (const [j, cell] of row.getChildren().entries())
          if ($isElementNode(cell))
            cell
              .clear()
              .append($createParagraphNode().append(text(`${i}${j}`)));
    return [table, $createImageNode({ src: '/a.png', altText: '' })];
  });
  expect(types(editor)).toEqual(['paragraph', 'paragraph']);
  expect(exportMarkdown(editor)).toBe('00 | 01\n\n10 | 11');
});

test('a callout and a code group leave their contents behind', () => {
  const { editor } = setup({ blocks: comment });
  insert(editor, () => [
    $createCalloutNode().append(
      $createParagraphNode().append(text('Note')),
      $createListNode('bullet').append($createListItemNode().append(text('a')))
    ),
    $createCodeGroupNode().append(
      $createCodeNode('ts').append(text('let a')),
      $createCodeNode('js').append(text('var a'))
    ),
  ]);
  expect(types(editor)).toEqual([
    'paragraph',
    'list',
    'paragraph',
    'paragraph',
  ]);
});

test('allowed blocks, and allowed blocks inside others, stay', () => {
  const { editor } = setup({ blocks: comment });
  insert(editor, () => [
    $createQuoteNode().append(text('Quoted')),
    $createListNode('bullet').append($createListItemNode().append(text('a'))),
  ]);
  expect(types(editor)).toEqual(['quote', 'list']);
});

test('a heading or a list changes to the nearest kind that is allowed', () => {
  const { editor } = setup({ blocks: ['h2', 'h3', 'bullet'] });
  insert(editor, () => [
    $createHeadingNode('h1').append(text('One')),
    $createHeadingNode('h5').append(text('Five')),
    $createListNode('check').append($createListItemNode().append(text('a'))),
  ]);
  expect(exportMarkdown(editor)).toBe('## One\n\n### Five\n\n- a');
});

test('imported Markdown follows the list', () => {
  const { editor } = setup({ blocks: comment });
  importMarkdown(editor, '# Title\n\n- one\n\n---\n\n```\ncode\n```');
  editor.read(() => undefined);
  expect(types(editor)).toEqual(['paragraph', 'list', 'paragraph']);
});

test('commands and menus refuse what is not allowed', () => {
  const { editor } = setup({ blocks: comment });
  insert(editor, () => [$createParagraphNode().append(text('Hi'))]);
  editor.update(() => $getRoot().selectEnd(), { discrete: true });
  setBlockType(editor, 'h1');
  editor.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined);
  editor.read(() => undefined);
  expect(types(editor)).not.toContain('heading');
  expect(types(editor)).not.toContain('horizontalrule');
  expect(supportsBlock(editor, 'quote')).toBe(true);
  for (const id of ['h1', 'table', 'image', 'divider', 'date', 'poll'])
    expect(supportsBlock(editor, id)).toBe(false);
});

test('a saved document keeps its blocks when the list is narrower', () => {
  const source = setup({}).editor;
  insert(source, () => [$createHeadingNode('h1').append(text('Saved'))]);
  const { editor } = setup({ blocks: comment });
  editor.setEditorState(
    editor.parseEditorState(JSON.stringify(source.getEditorState()))
  );
  editor.update(
    () => {
      const heading = $getRoot().getFirstChild();
      if ($isElementNode(heading)) heading.append(text(' title'));
    },
    { discrete: true }
  );
  expect(exportMarkdown(editor)).toBe('# Saved title');
  insert(editor, () => [$createHeadingNode('h1').append(text('New'))]);
  expect(exportMarkdown(editor)).toBe('New');
});

test('the toolbar drops controls for blocks that are not allowed', () => {
  const all = setup({}).html;
  const { html } = setup({ blocks: [] });
  for (const label of ['Insert table', 'Insert image', 'Divider', 'Block type'])
    expect({ label, all: all.includes(label) }).toEqual({ label, all: true });
  for (const label of ['Insert table', 'Insert image', 'Divider', 'Block type'])
    expect({ label, limited: html.includes(label) }).toEqual({
      label,
      limited: false,
    });
});

test('list buttons follow the list too', () => {
  const { html } = setup({ blocks: ['bullet'] });
  expect(html).toContain('Bulleted list');
  expect(html).not.toContain('Numbered list');
});

test('videos and files follow the list', () => {
  const { editor } = setup({ blocks: ['video'] });
  expect(acceptsFiles(editor, 'video')).toBe(true);
  expect(acceptsFiles(editor, 'file')).toBe(false);
  insert(editor, () => [
    $createVideoNode({ src: '/demo.mp4', name: 'demo.mp4' }),
    $createFileNode({ src: '/plan.pdf', name: 'plan.pdf' }),
  ]);
  expect(types(editor)).toEqual(['video', 'paragraph']);
  expect(exportMarkdown(editor)).toContain('plan.pdf');
});

test('typing a heading asks the list first', () => {
  const { editor } = setup({ blocks: ['h2'] });
  const [rule] = typingRules(editor, [headingTransformer]);
  if (rule?.type !== 'element') throw new Error('No heading rule');
  const typed = (marks: string) => {
    let result: unknown;
    insert(editor, () => [$createParagraphNode()]);
    editor.update(
      () => {
        const line = $getRoot().getFirstChild();
        if (!$isElementNode(line)) return;
        result = rule.replace(line, [], [`${marks} `, marks], false);
      },
      { discrete: true }
    );
    return { result, types: types(editor) };
  };
  expect(typed('#')).toEqual({ result: false, types: ['paragraph'] });
  expect(typed('##').types).toEqual(['heading']);
});

test('without the prop every block stays available', () => {
  const { editor } = setup({ extendedNodes: true });
  for (const id of ['h1', 'table', 'image', 'poll'])
    expect(supportsBlock(editor, id)).toBe(true);
});

test('an unknown id names the ones that work', () => {
  const log = spyOn(console, 'error').mockImplementation(() => undefined);
  setup({ blocks: ['heading1' as BlockId] });
  expect(log.mock.calls.flat().join(' ')).toContain('heading1');
  expect(log.mock.calls.flat().join(' ')).toContain('h1, h2');
  log.mockRestore();
});

test('every block a menu offers has an id that `blocks` accepts', () => {
  const known = new Set<string>(blockIds);
  const offered = [
    ...blockSpecs,
    ...slashItems,
    ...insertActions,
    ...fileItems,
  ];
  expect(offered.map(({ id }) => id).filter((id) => !known.has(id))).toEqual(
    []
  );
});
