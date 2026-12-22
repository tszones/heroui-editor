import { describe, expect, test } from 'bun:test';
import { $createHeadingNode, HeadingNode } from '@lexical/rich-text';
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
} from 'lexical';

import { $isEmptyDocument } from '../src/empty-document.ts';

function isEmpty(build: () => void) {
  const editor = createEditor({
    nodes: [HeadingNode],
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      $getRoot().clear();
      build();
    },
    { discrete: true }
  );
  return editor.read(() => $isEmptyDocument());
}

describe('empty document check', () => {
  test('accepts a root with no children', () => {
    expect(isEmpty(() => {})).toBe(true);
  });

  test('accepts one paragraph that holds no text', () => {
    expect(isEmpty(() => $getRoot().append($createParagraphNode()))).toBe(true);
    expect(
      isEmpty(() =>
        $getRoot().append($createParagraphNode().append($createTextNode('  ')))
      )
    ).toBe(true);
  });

  test('accepts a paragraph that only holds a line break', () => {
    expect(
      isEmpty(() =>
        $getRoot().append($createParagraphNode().append($createLineBreakNode()))
      )
    ).toBe(true);
  });

  test('treats an empty heading as content', () => {
    expect(isEmpty(() => $getRoot().append($createHeadingNode('h1')))).toBe(
      false
    );
  });

  test('treats a second block as content', () => {
    expect(
      isEmpty(() => {
        $getRoot().append($createParagraphNode());
        $getRoot().append($createParagraphNode());
      })
    ).toBe(false);
  });

  test('treats text as content', () => {
    expect(
      isEmpty(() =>
        $getRoot().append(
          $createParagraphNode().append($createTextNode('Mountain walk'))
        )
      )
    ).toBe(false);
  });
});
