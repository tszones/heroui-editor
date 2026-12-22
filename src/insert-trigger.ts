import {
  $getRoot,
  $getSelection,
  $isRangeSelection,
  type LexicalEditor,
} from 'lexical';

/**
 * Types a trigger such as `@` for somebody who pressed a button, so its menu
 * opens at the caret. Adds the space it needs after a word.
 */
export function insertTrigger(editor: LexicalEditor, trigger: string) {
  editor.focus(() =>
    editor.update(() => {
      const current = $getSelection();
      const selection = $isRangeSelection(current)
        ? current
        : $getRoot().selectEnd();
      const { offset, type } = selection.anchor;
      const text = selection.anchor.getNode().getTextContent();
      const before = type === 'text' ? text.slice(0, offset) : text;
      selection.insertText(
        before === '' || /\s$/u.test(before) ? trigger : ` ${trigger}`
      );
    })
  );
}
