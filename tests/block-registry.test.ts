import { describe, expect, test } from 'bun:test';
import { CodeNode } from '@lexical/code';
import { ListItemNode, ListNode } from '@lexical/list';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  type LexicalEditor,
} from 'lexical';

import { applyBlockType, readBlockType } from '../src/block-commands.ts';
import { $createBlockOfType } from '../src/block-insert.ts';
import {
  blockSpec,
  blockSpecs,
  blockSpecsById,
  textBlockSpecs,
} from '../src/block-registry.ts';
import { PullQuoteNode } from '../src/pull-quote-node.ts';
import {
  $createSplitBlockNode,
  SplitBlockNode,
  SplitLaneNode,
} from '../src/split-block.ts';
import { registerSplitBlock } from '../src/split-block-keys.ts';

function registryEditor() {
  const editor = createEditor({
    nodes: [
      HeadingNode,
      QuoteNode,
      CodeNode,
      ListNode,
      ListItemNode,
      PullQuoteNode,
      SplitBlockNode,
      SplitLaneNode,
    ],
    onError(error) {
      throw error;
    },
  });
  registerSplitBlock(editor);
  return editor;
}

function paragraphEditor(text = 'block text') {
  const editor = registryEditor();
  editor.update(
    () => {
      $getRoot()
        .clear()
        .append($createParagraphNode().append($createTextNode(text)));
    },
    { discrete: true }
  );
  return editor;
}

describe('block registry', () => {
  test('ids are unique and every create() matches its own spec', () => {
    const ids = blockSpecs.map((spec) => spec.id);
    expect(new Set(ids).size).toBe(ids.length);

    const editor = registryEditor();
    editor.update(
      () => {
        for (const spec of blockSpecs) {
          expect(spec.matches(spec.create())).toBe(true);
        }
      },
      { discrete: true }
    );
  });

  test('the selector lists text blocks but not insert-only blocks', () => {
    const ids = textBlockSpecs.map((spec) => spec.id);
    expect(ids).toContain('paragraph');
    expect(ids).toContain('code');
    expect(ids).not.toContain('split');
  });

  test('an unknown id still creates a paragraph', () => {
    const editor = registryEditor();
    editor.update(
      () => {
        expect($createBlockOfType('missing').getType()).toBe('paragraph');
      },
      { discrete: true }
    );
  });
});

describe('block type round trip', () => {
  const cases: Array<[string, string]> = [
    ['h2', 'heading'],
    ['quote', 'quote'],
    ['pullQuote', 'pull-quote'],
    ['code', 'code'],
  ];

  for (const [id, expected] of cases) {
    test(`applying ${id} reads back as ${id}`, () => {
      const editor = paragraphEditor();
      selectText(editor);
      applyBlockType(editor, id);
      editor.update(
        () => {
          expect($getRoot().getFirstChild()?.getType()).toBe(expected);
          expect(readBlockType()).toBe(id);
        },
        { discrete: true }
      );
    });
  }
});

describe('block type inside composite blocks', () => {
  test('a split block reads as split from inside a lane', () => {
    const editor = paragraphEditor();
    selectText(editor);
    applyBlockType(editor, 'paragraph');
    editor.update(
      () => {
        const block = blockSpec('split')?.create();
        $getRoot().append(block);
        const paragraph = block?.getFirstChild()?.getFirstChild();
        if (paragraph && 'selectStart' in paragraph) paragraph.selectStart();
        expect(readBlockType()).toBe('split');
      },
      { discrete: true }
    );
  });

  test('block conversion is ignored inside a split lane', () => {
    const editor = paragraphEditor();
    editor.update(
      () => {
        $getRoot().append($createSplitBlockNode());
        const lane = $getRoot().getLastChild()?.getFirstChild();
        const paragraph = lane?.getFirstChild();
        if (paragraph && 'selectStart' in paragraph) paragraph.selectStart();
      },
      { discrete: true }
    );

    applyBlockType(editor, 'h2');

    editor.update(
      () => {
        expect($getRoot().getLastChild()?.getType()).toBe('split');
        expect($getRoot().getLastChild()?.getChildren().length).toBe(2);
      },
      { discrete: true }
    );
  });

  test('every registered spec resolves through the map', () => {
    for (const spec of blockSpecs) {
      expect(blockSpecsById.get(spec.id)).toBe(spec);
    }
  });
});

function selectText(editor: LexicalEditor) {
  editor.update(
    () => {
      const text = $getRoot().getFirstChild()?.getFirstChild();
      if (text && 'select' in text) text.select(0, 3);
    },
    { discrete: true }
  );
}
