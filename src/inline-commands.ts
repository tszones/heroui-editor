import {
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { localeOf } from './announcer.ts';
import { focusDocument } from './block-focus.ts';
import type { InlineDefinition } from './define-inline.ts';
import { $ensureCaret } from './ensure-caret.ts';
import { $isInlineNode, inlineOf } from './inline-node.tsx';
import { readInlineData } from './inline-text.ts';
import { isTouchScreen } from './platform.ts';

/** Puts the caret right behind it, where the writer goes on. */
const $goBehind = (node: LexicalNode) => node.selectNext(0, 0);

export function updateInline(
  editor: LexicalEditor,
  key: NodeKey,
  patch: object
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if (!$isInlineNode(node)) return;
      const { __data: data } = node.getLatest();
      const isSame = Object.entries(patch).every(
        ([name, value]) => Reflect.get(data, name) === value
      );
      if (!isSame) node.getWritable().__data = { ...data, ...patch };
    },
    // The focus stays in the panel.
    { tag: [HISTORY_PUSH_TAG, SKIP_DOM_SELECTION_TAG] }
  );
}

export function removeInline(editor: LexicalEditor, key: NodeKey): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if (!$isInlineNode(node)) return;
      $goBehind(node);
      node.remove();
    },
    { tag: HISTORY_PUSH_TAG, onUpdate: () => backToText(editor) }
  );
}

/** A finger that chose something has not asked for the keyboard. */
function backToText(editor: LexicalEditor): void {
  if (!isTouchScreen()) focusDocument(editor);
}

export function leaveInline(editor: LexicalEditor, key: NodeKey): void {
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if ($isInlineNode(node)) $goBehind(node);
    },
    { onUpdate: () => backToText(editor) }
  );
}

/** Puts one at the caret and goes on behind it. One undo step. */
export function insertInline(
  editor: LexicalEditor,
  definition: InlineDefinition,
  data?: object
): void {
  const klass = Array.from(editor._nodes.values(), (entry) => entry.klass).find(
    (entry) => inlineOf(entry.prototype)?.type === definition.type
  );
  if (!klass)
    throw new Error(
      `insertInline: "${definition.type}" is not in the "extensions" of this editor.`
    );
  if (!editor.isEditable()) return;
  const fields = {
    ...definition.data,
    ...definition.start?.(localeOf(editor)),
    ...data,
  };
  editor.update(
    () => {
      const node = Reflect.construct(klass, [
        readInlineData(definition, fields),
      ]);
      $ensureCaret().insertNodes([node]);
      $goBehind(node);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}

/** Fields of the others of the same kind, in reading order. */
export function otherInlines(editor: LexicalEditor, key: NodeKey): object[] {
  return editor.getEditorState().read(() => {
    const own = $getNodeByKey(key);
    const found: object[] = [];
    const visit = (node: LexicalNode) => {
      if ($isElementNode(node)) node.getChildren().forEach(visit);
      else if ($isInlineNode(node) && node.getType() === own?.getType())
        if (node !== own) found.push(node.__data);
    };
    visit($getRoot());
    return found;
  });
}
