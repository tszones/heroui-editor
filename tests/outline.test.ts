import { describe, expect, test } from 'bun:test';
import { $createHeadingNode, HeadingNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
} from 'lexical';

import { $readOutline, jumpToHeading, readOutline } from '../src/outline.ts';
import { PullQuoteNode } from '../src/pull-quote-node.ts';

function headingEditor() {
  const editor = createEditor({
    nodes: [HeadingNode, PullQuoteNode],
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      $getRoot()
        .clear()
        .append(
          $createHeadingNode('h1').append($createTextNode('Opening')),
          $createParagraphNode().append($createTextNode('Body')),
          $createHeadingNode('h2').append($createTextNode('  Details  ')),
          $createHeadingNode('h1').append($createTextNode('Closing'))
        );
    },
    { discrete: true }
  );
  return editor;
}

describe('document outline', () => {
  test('lists headings in document order with their level', () => {
    const editor = headingEditor();
    const entries = editor.read(() => $readOutline());
    expect(entries.map(({ level, text }) => ({ level, text }))).toEqual([
      { level: 1, text: 'Opening' },
      { level: 2, text: 'Details' },
      { level: 1, text: 'Closing' },
    ]);
  });

  test('ignores paragraphs and non-heading blocks', () => {
    const editor = headingEditor();
    expect(readOutline(editor)).toHaveLength(3);
  });

  test('jumps the caret to the chosen heading', async () => {
    const editor = headingEditor();
    const key = readOutline(editor)[1]?.key;
    expect(key).toBeTruthy();
    jumpToHeading(editor, String(key));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(
      editor.read(() => $getRoot().getChildren()[2]?.getTextContent())
    ).toBe('  Details  ');
  });
});
