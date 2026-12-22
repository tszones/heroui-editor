import { describe, expect, test } from 'bun:test';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  createEditor,
  DELETE_CHARACTER_COMMAND,
  KEY_BACKSPACE_COMMAND,
  KEY_TAB_COMMAND,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { exportMarkdown } from '../src/document-io.ts';
import {
  $createSplitBlockNode,
  $isSplitBlockNode,
  $isSplitLaneNode,
  $splitLanes,
  SplitBlockNode,
  SplitLaneNode,
} from '../src/split-block.ts';
import {
  $escapeLaneStart,
  $moveBetweenLanes,
  registerSplitBlock,
} from '../src/split-block-keys.ts';

function splitEditor() {
  const editor = createEditor({
    nodes: [SplitBlockNode, SplitLaneNode],
    onError(error) {
      throw error;
    },
  });
  registerSplitBlock(editor);
  return editor;
}

function $laneText(block: LexicalNode | null | undefined) {
  if (!$isSplitBlockNode(block)) return [];
  return block
    .getChildren()
    .filter($isSplitLaneNode)
    .map((lane) => lane.getTextContent());
}

function seeded(editor: LexicalEditor, front = 'front', back = 'back') {
  editor.update(
    () => {
      $getRoot().clear().append($createSplitBlockNode());
      const block = $getRoot().getFirstChild();
      if (!$isSplitBlockNode(block)) return;
      const lanes = block.getChildren().filter($isSplitLaneNode);
      const text = [front, back];
      lanes.forEach((lane, index) => {
        const paragraph = lane.getFirstChild();
        if ($isElementNode(paragraph)) {
          paragraph.append($createTextNode(text[index] ?? ''));
        }
      });
    },
    { discrete: true }
  );
  return editor;
}

describe('split block structure', () => {
  test('starts with two lanes that each hold a paragraph', () => {
    const editor = seeded(splitEditor());
    expect(editor.read(() => $laneText($getRoot().getFirstChild()))).toEqual([
      'front',
      'back',
    ]);
  });

  test('adds the missing lane back when one is removed', () => {
    const editor = seeded(splitEditor());
    editor.update(
      () => {
        const block = $getRoot().getFirstChild();
        if (!$isSplitBlockNode(block)) return;
        block.getLastChild()?.remove();
      },
      { discrete: true }
    );
    expect(editor.read(() => $laneText($getRoot().getFirstChild()))).toEqual([
      'front',
      '',
    ]);
  });

  test('keeps a paragraph inside an emptied lane', () => {
    const editor = seeded(splitEditor());
    editor.update(
      () => {
        const block = $getRoot().getFirstChild();
        if (!$isSplitBlockNode(block)) return;
        const lane = block.getChildren().filter($isSplitLaneNode)[0];
        lane?.clear();
      },
      { discrete: true }
    );
    expect(
      editor.read(() => {
        const block = $getRoot().getFirstChild();
        if (!$isElementNode(block)) return undefined;
        return block
          .getChildren()
          .filter($isSplitLaneNode)[0]
          ?.getChildrenSize();
      })
    ).toBe(1);
  });
});

describe('split block serialization', () => {
  test('round-trips through JSON with the lane property', () => {
    const editor = seeded(splitEditor());
    const state = JSON.stringify(editor.getEditorState().toJSON());
    expect(state).toContain('"split"');
    expect(state).toContain('"second"');

    const target = splitEditor();
    target.setEditorState(target.parseEditorState(state));
    expect(target.read(() => $laneText($getRoot().getFirstChild()))).toEqual([
      'front',
      'back',
    ]);
  });

  test('exports both lanes as consecutive markdown blocks', () => {
    const editor = seeded(splitEditor());
    expect(exportMarkdown(editor)).toBe('front\n\nback');
  });
});

describe('region layouts', () => {
  for (const layout of ['card', 'columns', 'collapsible'] as const) {
    test(
      layout + ' keeps layout, text and disclosure state across saves',
      () => {
        const editor = splitEditor();
        editor.update(
          () => {
            const block = $createSplitBlockNode(layout);
            if (layout === 'collapsible') block.setOpen(false);
            $getRoot().append(block);
            for (const lane of $splitLanes(block)) {
              const paragraph = lane.getFirstChild();
              if ($isElementNode(paragraph))
                paragraph.append($createTextNode(lane.__lane));
            }
          },
          { discrete: true }
        );
        const restored = splitEditor();
        restored.setEditorState(
          restored.parseEditorState(JSON.stringify(editor.getEditorState()))
        );
        restored.read(() => {
          const block = $getRoot().getFirstChild();
          if (!$isSplitBlockNode(block)) throw new Error('Missing block');
          expect(block.getLayout()).toBe(layout);
          expect(block.isOpen()).toBe(layout !== 'collapsible');
        });
        expect(exportMarkdown(restored)).toBe(
          layout === 'columns' ? 'first\n\nsecond\n\nthird' : 'first\n\nsecond'
        );
      }
    );
  }

  test('repairs a removed middle column in place and tabs through all three', () => {
    const editor = splitEditor();
    editor.update(
      () => {
        const block = $createSplitBlockNode('columns');
        $getRoot().append(block);
        $splitLanes(block)[1].remove();
      },
      { discrete: true }
    );
    editor.update(
      () => {
        const block = $getRoot().getFirstChild();
        if (!$isSplitBlockNode(block)) throw new Error('Missing block');
        expect($splitLanes(block).map((lane) => lane.__lane)).toEqual([
          'first',
          'second',
          'third',
        ]);
        block.selectStart();
        expect($moveBetweenLanes('next')).toBe(true);
        expect($moveBetweenLanes('next')).toBe(true);
        expect(laneOfSelection()).toBe('third');
      },
      { discrete: true }
    );
  });
});

describe('split block keyboard', () => {
  test('moving to the next lane lands in the second lane', () => {
    const editor = seeded(splitEditor());
    editor.update(
      () => {
        const block = $getRoot().getFirstChild();
        if (!$isSplitBlockNode(block)) return;
        const first = block.getChildren().filter($isSplitLaneNode)[0];
        const paragraph = first?.getFirstChild();
        const text = $isElementNode(paragraph)
          ? paragraph.getFirstChild()
          : null;
        if ($isTextNode(text)) {
          text.select(text.getTextContentSize(), text.getTextContentSize());
        }
        expect($moveBetweenLanes('next')).toBe(true);
        expect($moveBetweenLanes('next')).toBe(false);
      },
      { discrete: true }
    );

    expect(editor.read(() => laneOfSelection())).toBe('second');
  });

  test('backspace at the start of a lane does not merge the block away', () => {
    const editor = seeded(splitEditor());
    editor.update(
      () => {
        const block = $getRoot().getFirstChild();
        if (!$isSplitBlockNode(block)) return;
        const second = block.getChildren().filter($isSplitLaneNode)[1];
        const paragraph = second?.getFirstChild();
        const text = $isElementNode(paragraph)
          ? paragraph.getFirstChild()
          : null;
        if ($isTextNode(text)) text.select(0, 0);
        expect($escapeLaneStart()).toBe(true);
      },
      { discrete: true }
    );

    expect(editor.read(() => $laneText($getRoot().getFirstChild()))).toEqual([
      'front',
      'back',
    ]);
    expect(editor.read(() => laneOfSelection())).toBe('first');
  });
});

describe('split block forward delete', () => {
  test('forward delete at the end of a lane moves into the next lane', () => {
    const editor = seeded(splitEditor());
    editor.update(
      () => {
        const block = $getRoot().getFirstChild();
        if (!$isSplitBlockNode(block)) return;
        const first = block.getChildren().filter($isSplitLaneNode)[0];
        const text = first?.getLastDescendant();
        if ($isTextNode(text)) {
          const size = text.getTextContentSize();
          text.select(size, size);
        }
      },
      { discrete: true }
    );

    expect(editor.dispatchCommand(DELETE_CHARACTER_COMMAND, false)).toBe(true);
    expect(editor.read(() => $laneText($getRoot().getFirstChild()))).toEqual([
      'front',
      'back',
    ]);
    expect(editor.read(() => laneOfSelection())).toBe('second');
  });

  test('forward delete inside a lane is left to the editor', () => {
    const editor = seeded(splitEditor());
    editor.update(
      () => {
        const block = $getRoot().getFirstChild();
        if (!$isSplitBlockNode(block)) return;
        const first = block.getChildren().filter($isSplitLaneNode)[0];
        const text = first?.getFirstDescendant();
        if ($isTextNode(text)) text.select(2, 2);
      },
      { discrete: true }
    );

    expect(editor.dispatchCommand(DELETE_CHARACTER_COMMAND, false)).toBe(false);
  });

  test('forward delete at the end of the last lane keeps the next block', () => {
    const editor = seeded(splitEditor());
    editor.update(
      () => {
        const trailing = $createParagraphNode().append(
          $createTextNode('after')
        );
        $getRoot().append(trailing);
        const block = $getRoot().getFirstChild();
        if (!$isSplitBlockNode(block)) return;
        const second = block.getChildren().filter($isSplitLaneNode)[1];
        const text = second?.getLastDescendant();
        if ($isTextNode(text)) {
          const size = text.getTextContentSize();
          text.select(size, size);
        }
      },
      { discrete: true }
    );

    expect(editor.dispatchCommand(DELETE_CHARACTER_COMMAND, false)).toBe(true);
    expect(editor.read(() => $getRoot().getLastChild()?.getTextContent())).toBe(
      'after'
    );
  });
});

function laneOfSelection() {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  let node: LexicalNode | null = selection.anchor.getNode();
  while (node && !$isSplitLaneNode(node)) node = node.getParent();
  return $isSplitLaneNode(node) ? node.__lane : null;
}
