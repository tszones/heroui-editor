import { expect, test } from 'bun:test';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  createEditor,
} from 'lexical';
import { $savedText } from '../src/insert-document-block.ts';

test('a saved selection has no text once its paragraph is gone', () => {
  const editor = createEditor({
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      const text = $createTextNode('Hanzi');
      $getRoot().append($createParagraphNode().append(text));
      text.select(0, 5);
    },
    { discrete: true }
  );
  const selection = editor.read(() => $getSelection()?.clone() ?? null);
  expect(editor.read(() => $savedText(selection))).toBe('Hanzi');
  editor.update(() => void $getRoot().clear().append($createParagraphNode()), {
    discrete: true,
  });
  expect(editor.read(() => $savedText(selection))).toBeUndefined();
});
