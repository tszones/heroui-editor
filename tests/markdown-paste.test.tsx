import { expect, test } from 'bun:test';
import { $createCodeNode } from '@lexical/code';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
  PASTE_COMMAND,
  REDO_COMMAND,
  type SerializedPartial,
  UNDO_COMMAND,
} from 'lexical';
import { renderToString } from 'react-dom/server';
import { exportMarkdown } from '../src/document-io.ts';
import { loadDocumentParts } from '../src/document-parts-store.ts';
import { Editor, type EditorProps } from '../src/editor.tsx';
import { ImageNode, type SerializedImageNode } from '../src/image-node.tsx';
import { loadWriting } from '../src/writing-on-demand.tsx';

await Promise.all([loadWriting(), loadDocumentParts()]);

function setup(props: EditorProps = {}) {
  const instances: LexicalEditor[] = [];
  function Capture() {
    const [editor] = useLexicalComposerContext();
    instances.push(editor);
    return null;
  }
  renderToString(
    <Editor {...props}>
      <Capture />
    </Editor>
  );
  const [editor] = instances;
  // Stop before the browser-only rich text fallback. Only claimed pastes cancel the event.
  editor.registerCommand(PASTE_COMMAND, () => true, COMMAND_PRIORITY_LOW);
  editor.update(
    () => $getRoot().clear().append($createParagraphNode()).selectEnd(),
    {
      discrete: true,
    }
  );
  return editor;
}

function paste(
  editor: LexicalEditor,
  text: string,
  extra: Record<string, string> = {},
  files: File[] = []
) {
  const data: Record<string, string> = { 'text/plain': text, ...extra };
  // Bun has Event but no ClipboardEvent constructor.
  const event = new Event('paste', { cancelable: true }) as ClipboardEvent;
  Object.defineProperty(event, 'clipboardData', {
    value: {
      files,
      types: Object.keys(data),
      getData: (type: string) => data[type] ?? '',
    },
  });
  editor.update(() => editor.dispatchCommand(PASTE_COMMAND, event), {
    discrete: true,
  });
  return event.defaultPrevented;
}

function selectMiddle(editor: LexicalEditor) {
  editor.update(
    () => {
      const text = $createTextNode('前原文后');
      $getRoot().clear().append($createParagraphNode().append(text));
      text.select(1, 3);
    },
    { discrete: true }
  );
}

test('Markdown paste replaces only the selection, keeping inline formats and spaces in one undo step', async () => {
  const editor = setup({ extendedNodes: false });
  const stop = registerHistory(editor, createEmptyHistoryState(), 1000);
  try {
    selectMiddle(editor);
    const source =
      ' **加粗**、*斜体*、~~删除~~、`代码`、==高亮== 和 [链接](/docs) ';
    expect(paste(editor, source)).toBe(true);
    expect(exportMarkdown(editor)).toBe(`前${source}后`);
    editor.dispatchCommand(UNDO_COMMAND, undefined);
    await Promise.resolve();
    expect(exportMarkdown(editor)).toBe('前原文后');
    editor.dispatchCommand(REDO_COMMAND, undefined);
    await Promise.resolve();
    expect(exportMarkdown(editor)).toBe(`前${source}后`);
  } finally {
    stop();
  }
});

test('keeps the caret after the pasted text inside a paragraph', () => {
  const editor = setup();
  editor.update(
    () => {
      const text = $createTextNode('前后');
      $getRoot().clear().append($createParagraphNode().append(text));
      text.select(1, 1);
    },
    { discrete: true }
  );
  expect(paste(editor, '先**加粗**再继续')).toBe(true);
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) selection.insertText('写');
    },
    { discrete: true }
  );
  expect(exportMarkdown(editor)).toBe('前先**加粗**再继续写后');
});

test('splits around structured blocks without flattening a heading or moving the selected range into a cell', () => {
  const editor = setup();
  selectMiddle(editor);
  const source = [
    '## 标题',
    '- [x] **完成**\n- [ ] 复查',
    '> 引用',
    '---',
    '| 名称 |\n| --- |\n| **加粗** |',
    '```md\n**原样**\n```',
  ].join('\n\n');
  expect(paste(editor, source.replaceAll('\n', '\r\n'))).toBe(true);
  expect(exportMarkdown(editor)).toBe(`前\n\n${source}\n\n后`);
});

test('uses the Markdown clipboard type and the host’s registered transformers', () => {
  const editor = setup({ extendedNodes: false });
  expect(
    paste(editor, 'fallback', { 'text/markdown': '1. **One**\n2. Two' })
  ).toBe(true);
  expect(exportMarkdown(editor)).toBe('1. **One**\n2. Two');
  expect(paste(editor, '$$x^2$$')).toBe(false);
  const full = setup();
  expect(paste(full, '$$x^2$$')).toBe(true);
  expect(full.read(() => $getRoot().getFirstChild()?.getType())).toBe(
    'equation'
  );
});

test('keeps literal text when the clipboard only provides Markdown', () => {
  const editor = setup();
  expect(paste(editor, '', { 'text/markdown': '没有标记' })).toBe(true);
  expect(exportMarkdown(editor)).toBe('没有标记');
  editor.update(
    () => $getRoot().clear().append($createCodeNode()).selectEnd(),
    { discrete: true }
  );
  expect(paste(editor, '', { 'text/markdown': '**raw**' })).toBe(true);
  expect(editor.read(() => $getRoot().getTextContent())).toBe('**raw**');
});

test('pastes a standalone image through the host’s registered image class', () => {
  class HostImage extends ImageNode {
    static getType() {
      return 'image';
    }
    static clone(node: HostImage) {
      return new HostImage(node.__src, node.__altText, node.__key);
    }
    static importJSON({
      src,
      altText,
    }: SerializedPartial<SerializedImageNode>) {
      if (src !== '/photo.png') throw new Error('Unknown image');
      return new HostImage(src, altText);
    }
  }
  const editor = setup({ extendedNodes: false, nodes: [HostImage] });
  selectMiddle(editor);
  expect(paste(editor, '![missing](/missing.png)')).toBe(false);
  expect(exportMarkdown(editor)).toBe('前原文后');
  expect(paste(editor, '![photo](/photo.png)')).toBe(true);
  editor.read(() => {
    const image = $getRoot().getChildAtIndex(1);
    expect(image).toBeInstanceOf(HostImage);
    expect(image?.exportJSON()).toMatchObject({
      src: '/photo.png',
      altText: 'photo',
    });
  });
});

test('defers ordinary text, rich clipboard payloads and files without touching the selection', () => {
  const editor = setup();
  selectMiddle(editor);
  for (const text of [
    '  plain\ntext  ',
    '2 * 3 * 4',
    'snake_case_key',
    '**unfinished',
    '| name |',
  ]) {
    expect(paste(editor, text)).toBe(false);
  }
  expect(paste(editor, '**text**', { 'text/html': '<em>text</em>' })).toBe(
    false
  );
  expect(
    paste(editor, '**text**', { 'application/x-lexical-editor': '{}' })
  ).toBe(false);
  expect(paste(editor, '**text**', {}, [new File([], 'note.png')])).toBe(false);
  expect(exportMarkdown(editor)).toBe('前原文后');
  expect(paste(editor, '**新**')).toBe(true);
  expect(exportMarkdown(editor)).toBe('前**新**后');
});

test('leaves code and read-only editors alone and preserves URL paste', () => {
  const editor = setup();
  editor.setEditable(false);
  expect(paste(editor, '**raw**')).toBe(false);
  editor.setEditable(true);
  selectMiddle(editor);
  expect(paste(editor, 'https://example.org')).toBe(true);
  expect(exportMarkdown(editor)).toBe('前[原文](https://example.org)后');
  editor.update(
    () => {
      const text = $createTextNode('inline').toggleFormat('code');
      $getRoot().clear().append($createParagraphNode().append(text));
      text.select(2, 2).setFormat(text.getFormat());
    },
    { discrete: true }
  );
  expect(paste(editor, '**raw**')).toBe(false);
  editor.update(
    () => $getRoot().clear().append($createCodeNode()).selectEnd(),
    { discrete: true }
  );
  expect(paste(editor, '## raw')).toBe(false);
});
