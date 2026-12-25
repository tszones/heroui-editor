import { mergeRegister } from '@lexical/utils';
import {
  $addUpdateTag,
  $createParagraphNode,
  $getSelection,
  $isBlockContainer,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  BLUR_COMMAND,
  COMMAND_PRIORITY_CRITICAL,
  KEY_DOWN_COMMAND,
  COMMAND_PRIORITY_LOW,
  HISTORY_PUSH_TAG,
  KEY_ENTER_COMMAND,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { isRestoredText } from './editor-history.ts';
import { isComposingKey } from './ime.ts';

// A menu can mount after the first key. Only resume at a freshly edited leaf.
export const lastTypedLeaf = new WeakMap<LexicalEditor, NodeKey>();

export interface LineRules {
  code?: (language?: string) => ElementNode;
  divider?: () => LexicalNode;
}

/** Keep the identity of the typed leaf through lazy registration. Enter is an
 * event, not a character that can be recovered by replaying paragraph text. */
export function watchEarlyTyping(
  editor: LexicalEditor,
  rules: LineRules,
  accepts: (parent: LexicalNode | null) => boolean = $isBlockContainer
) {
  let waiting: Set<NodeKey> | undefined = new Set();
  let typed: NodeKey | undefined;
  function $confirm(space: boolean) {
    const selection = $getSelection();
    if (
      !editor.isEditable() ||
      editor.isComposing() ||
      !$isRangeSelection(selection) ||
      !selection.isCollapsed()
    )
      return false;
    const text = selection.anchor.getNode();
    if (
      selection.anchor.key !== typed ||
      !$isTextNode(text) ||
      text.hasFormat('code')
    )
      return false;
    const value = text.getTextContent();
    const line = text.getParent();
    if (
      selection.anchor.offset !== value.length ||
      !$isParagraphNode(line) ||
      line.getChildrenSize() !== 1 ||
      !accepts(line.getParent())
    )
      return false;
    const fence = /^(?:···|[ \t]*[`｀]{3,})([\w-]+)?$/.exec(
      space ? value.slice(0, -1) : value
    );
    if (fence && rules.code) line.replace(rules.code(fence[1])).select(0, 0);
    else if (!space && rules.divider && /^[-－]{3}$/.test(value)) {
      line
        .replace(rules.divider())
        .insertAfter($createParagraphNode())
        .selectStart();
    } else return false;
    $addUpdateTag(HISTORY_PUSH_TAG);
    return true;
  }
  function reset() {
    lastTypedLeaf.delete(editor);
    typed = undefined;
    waiting?.clear();
    return false;
  }
  const stop = mergeRegister(
    // Stop Lexical's own fallback key bindings too. The browser keeps the
    // native key for the IME because we never prevent its default action.
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      isComposingKey,
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(BLUR_COMMAND, reset, COMMAND_PRIORITY_LOW),
    editor.registerUpdateListener(
      ({ editorState, prevEditorState, dirtyLeaves, tags }) => {
        if (isRestoredText(tags) || !editor.isEditable()) {
          reset();
          return;
        }
        const selection = editorState._selection;
        if (!$isRangeSelection(selection)) return;
        const key = selection.anchor.key;
        if (typed !== key) typed = undefined;
        if (!dirtyLeaves.has(key)) return;
        const text = editorState._nodeMap.get(key);
        if (!$isTextNode(text) || !text.__parent) return;
        lastTypedLeaf.set(editor, key);
        const value = text.__text;
        if (typed !== key) {
          // Only a newly filled empty paragraph may be replayed or confirmed.
          const old = prevEditorState._nodeMap.get(text.__parent);
          if (!$isParagraphNode(old) || old.__size) return;
          typed = key;
          waiting?.add(text.__parent);
        }
        if (/[ 　]$/.test(value) && /^[·`｀ \t]/.test(value))
          editor.update(() => $confirm(true));
      }
    ),
    editor.registerCommand(
      KEY_ENTER_COMMAND,
      (event) => {
        if (
          event?.shiftKey ||
          (event && isComposingKey(event)) ||
          !$confirm(false)
        )
          return false;
        event?.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_LOW
    )
  );
  return {
    stop,
    finish() {
      const keys = waiting!;
      waiting = undefined;
      return keys;
    },
  };
}
