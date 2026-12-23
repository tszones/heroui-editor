import { $isLinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link';
import {
  $getSelection,
  $isNodeSelection,
  $isRangeSelection,
  $setSelection,
  type BaseSelection,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { type SelectionOptions, selectionFrom } from './deprecation.ts';
import { normalizeUrl } from './url-policy.ts';

export { isWebUrl, normalizeUrl } from './url-policy.ts';

/** The address stays plain text, also where typing would make it a link. */
export const LINK_REMOVED_TAG = 'heroui-editor:link-removed';

/** True for a code block, without loading what draws one. */
export const $isCodeBlock = (node: LexicalNode | null) =>
  node?.getType() === 'code';

/** URL of the link the caret sits in, if any. Must run inside a read/update. */
export function $readLinkUrl(): string | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;

  const anchor = selection.anchor.getNode();
  if ($isLinkNode(anchor)) return anchor.getURL();

  const parent = anchor.getParent();
  if ($isLinkNode(parent)) return parent.getURL();

  return null;
}

/** Links the selected text, or takes its link away with `null`. */
export function setLink(
  editor: LexicalEditor,
  url: string | null,
  options?: SelectionOptions
): void;
/** @deprecated Pass `{ selection }`. */
export function setLink(
  editor: LexicalEditor,
  url: string | null,
  selection: BaseSelection | null
): void;
export function setLink(
  editor: LexicalEditor,
  url: string | null,
  options?: SelectionOptions | BaseSelection | null
): void {
  const selection = selectionFrom('setLink', options);
  if (!editor.isEditable()) return;
  let nextUrl: string | null = null;
  if (url !== null) {
    const normalized = normalizeUrl(url);
    if (!normalized) return;
    nextUrl = normalized;
  }
  if (selection) {
    // The link input steals focus; restore the range the user selected before
    // the command runs, or the link would be applied to nothing.
    editor.update(() => $setSelection(selection.clone()), { discrete: true });
  }
  // A link holds words. Around whole selected blocks it would break the page.
  if (editor.read(() => $isNodeSelection($getSelection()))) return;
  if (nextUrl) editor.dispatchCommand(TOGGLE_LINK_COMMAND, nextUrl);
  else
    editor.update(
      () => void editor.dispatchCommand(TOGGLE_LINK_COMMAND, null),
      { tag: LINK_REMOVED_TAG }
    );
}

export function captureSelection(editor: LexicalEditor): BaseSelection | null {
  return editor.getEditorState().read(() => $getSelection()?.clone() ?? null);
}
