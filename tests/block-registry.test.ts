import { describe, expect, test } from 'bun:test';
import { CodeNode } from '@lexical/code';
import { ListItemNode, ListNode } from '@lexical/list';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  $isParagraphNode,
  $isTextNode,
  createEditor,
  type LexicalEditor,
} from 'lexical';
import { $createBlockOfType } from '../src/block-insert.ts';
import {
  blockSpec,
  blockSpecs,
  blockSpecsById,
  textBlockSpecs,
} from '../src/block-registry.ts';
import { setBlockType } from '../src/block-type-command.ts';
import { CalloutNode } from '../src/callout-node.ts';
import { readBlockType } from '../src/clear-formatting.ts';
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
      CalloutNode,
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
      setBlockType(editor, id);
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
  test('a line in a lane reads as its own type', () => {
    const editor = paragraphEditor();
    selectText(editor);
    setBlockType(editor, 'paragraph');
    editor.update(
      () => {
        const block = blockSpec('split')?.create();
        if (!block || !$isElementNode(block))
          throw new Error('Missing split block');
        $getRoot().append(block);
        const lane = block.getFirstChild();
        const paragraph = $isElementNode(lane) ? lane.getFirstChild() : null;
        if ($isParagraphNode(paragraph)) paragraph.selectStart();
        expect(readBlockType()).toBe('paragraph');
      },
      { discrete: true }
    );
  });

  test('block conversion is ignored inside a split lane', () => {
    const editor = paragraphEditor();
    editor.update(
      () => {
        $getRoot().append($createSplitBlockNode());
        const block = $getRoot().getLastChild();
        const lane = $isElementNode(block) ? block.getFirstChild() : null;
        const paragraph = $isElementNode(lane) ? lane.getFirstChild() : null;
        if ($isParagraphNode(paragraph)) paragraph.selectStart();
      },
      { discrete: true }
    );

    setBlockType(editor, 'h2');

    editor.update(
      () => {
        const block = $getRoot().getLastChild();
        expect(block?.getType()).toBe('split');
        expect($isElementNode(block) ? block.getChildren().length : 0).toBe(2);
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
      const block = $getRoot().getFirstChild();
      const text = $isElementNode(block) ? block.getFirstChild() : null;
      if ($isTextNode(text)) text.select(0, 3);
    },
    { discrete: true }
  );
}
