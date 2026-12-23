import { expect, test } from 'bun:test';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  DecoratorNode,
} from 'lexical';
import { renderToString } from 'react-dom/server';
import { supportsBlock } from '../src/block-support.ts';
import { $readDocumentStats } from '../src/document-stats.ts';
import { Editor, type EditorProps } from '../src/editor.tsx';
import { EmbedNode } from '../src/embed-node.tsx';
import { EquationNode } from '../src/equation-node.tsx';
import { useInsertMenu } from '../src/insert-menu.tsx';

function render(props: EditorProps) {
  const actions: string[] = [];
  function Probe() {
    const [editor] = useLexicalComposerContext();
    const { items } = useInsertMenu(editor);
    actions.push(...items.map((item) => item.id));
    for (const id of [
      'paragraph',
      'card',
      'split',
      'columns',
      'collapsible',
      'pullQuote',
    ]) {
      if (supportsBlock(editor, id)) actions.push(id);
    }
    if (editor.hasNode(EquationNode)) actions.push('equation-node');
    if (editor.hasNode(EmbedNode)) actions.push('embed-node');
    return null;
  }
  const html = renderToString(
    <Editor {...props}>
      <Probe />
    </Editor>
  );
  return { html, actions };
}

test('a constrained host only registers nodes it can store', () => {
  const { actions } = render({
    extendedNodes: false,
    embeds: true,
    equations: true,
  });
  expect(actions).toEqual(['date', 'footnote', 'emoji', 'paragraph']);
});

test('media loading and speech are opt-in, existing documents can still render', () => {
  const { actions } = render({});
  for (const id of [
    'equation',
    'equation-node',
    'embed-node',
    'poll',
    'review',
    'ruby',
    'card',
    'columns',
    'collapsible',
  ])
    expect(actions).toContain(id);
  expect(actions).not.toContain('embed');
  expect(actions).not.toContain('dictation');
  const enabled = render({
    embeds: true,
    dictation: true,
    emoji: false,
  }).actions;
  expect(enabled).toContain('embed');
  expect(enabled).toContain('dictation');
  expect(enabled).not.toContain('emoji');
});

test('a host formula node keeps its own insertion path', () => {
  class HostFormula extends DecoratorNode<null> {
    static getType() {
      return 'formula';
    }
    static clone(node: HostFormula) {
      return new HostFormula(node.__key);
    }
  }
  expect(render({ nodes: [HostFormula] }).actions).not.toContain('equation');
});

test('Arabic direction, labels and word boundaries work together', () => {
  const { html } = render({
    locale: 'ar',
    messages: { writing: { insert: 'إدراج' } },
  });
  expect(html).toContain('dir="rtl"');
  expect(html).toContain('إدراج');
  const editor = createEditor();
  editor.update(
    () => {
      $getRoot().append(
        $createParagraphNode().append(
          $createTextNode('هذه ملاحظات المسودة الأولى. 中文 café')
        )
      );
      expect($readDocumentStats().words).toBe(7);
    },
    { discrete: true }
  );
});
