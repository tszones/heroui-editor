import { describe, expect, test } from 'bun:test';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  $isTextNode,
  createEditor,
  type LexicalEditor,
} from 'lexical';
import { setBlockType } from '../src/block-type-command.ts';
import { readBlockType } from '../src/clear-formatting.ts';
import { $createPullQuoteNode, PullQuoteNode } from '../src/pull-quote-node.ts';

function pullQuoteEditor() {
  return createEditor({
    nodes: [PullQuoteNode],
    onError(error) {
      throw error;
    },
  });
}

function seeded(editor: LexicalEditor) {
  editor.update(
    () => {
      $getRoot()
        .clear()
        .append(
          $createParagraphNode().append($createTextNode('Before')),
          $createPullQuoteNode().append(
            $createTextNode('Writing is rewriting.')
          ),
          $createParagraphNode().append($createTextNode('After'))
        );
    },
    { discrete: true }
  );
  return editor;
}

describe('pull quote block', () => {
  test('keeps its own node type and content in the serialized document', () => {
    const editor = seeded(pullQuoteEditor());
    const json = editor.getEditorState().toJSON() as {
      root: { children: { type: string; version: number }[] };
    };
    expect(json.root.children.map((node) => node.type)).toEqual([
      'paragraph',
      'pull-quote',
      'paragraph',
    ]);
    expect(
      editor.read(() =>
        $getRoot()
          .getChildren()
          .map((node) => node.getTextContent())
      )
    ).toEqual(['Before', 'Writing is rewriting.', 'After']);
  });
});

describe('pull quote serialization', () => {
  test('serializes back into the same node after a reload', () => {
    const source = seeded(pullQuoteEditor());
    const state = JSON.stringify(source.getEditorState().toJSON());

    const target = pullQuoteEditor();
    target.setEditorState(target.parseEditorState(state));
    expect(target.read(() => $getRoot().getChildAtIndex(1)?.getType())).toBe(
      'pull-quote'
    );
  });

  test('reads and applies the block type from a selection', () => {
    const editor = pullQuoteEditor();
    editor.update(
      () => {
        $getRoot()
          .clear()
          .append(
            $createParagraphNode().append(
              $createTextNode('Writing is rewriting.')
            )
          );
      },
      { discrete: true }
    );
    editor.update(
      () => {
        const paragraph = $getRoot().getFirstChildOrThrow();
        if (!$isElementNode(paragraph)) throw new Error('Missing paragraph');
        const text = paragraph.getFirstChildOrThrow();
        if (!$isTextNode(text)) throw new Error('Missing text');
        text.select(0, 3);
        expect(readBlockType()).toBe('paragraph');
        setBlockType(editor, 'pullQuote');
      },
      { discrete: true }
    );
    editor.update(
      () => {
        const block = $getRoot().getFirstChild();
        expect(block?.getType()).toBe('pull-quote');
        block?.selectStart();
        expect(readBlockType()).toBe('pullQuote');
      },
      { discrete: true }
    );
  });
});
