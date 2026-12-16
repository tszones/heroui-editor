import { $isCodeNode } from '@lexical/code';
import { $createLinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link';
import {
  $addUpdateTag,
  $createTextNode,
  $getSelection,
  $isEventFromEmbeddedInput,
  $isRangeSelection,
  $isTextNode,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
  PASTE_COMMAND,
  PASTE_TAG,
} from 'lexical';
import { $readLinkUrl, isWebUrl } from './link-url.ts';

export function $pasteWebUrl(editor: LexicalEditor, url: string) {
  if (!editor.isEditable() || !isWebUrl(url)) return false;
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || selection.hasFormat('code'))
    return false;
  const anchor = selection.anchor.getNode();
  if ($isCodeNode(anchor) || $isCodeNode(anchor.getParent())) return false;
  if (selection.isCollapsed()) {
    if ($readLinkUrl()) return false;
    const link = $createLinkNode(url).append($createTextNode(url));
    selection.insertNodes([link]);
    link.selectNext(0, 0);
  } else {
    if (!selection.getNodes().every((n) => $isTextNode(n) && n.isSimpleText()))
      return false;
    if (!editor.dispatchCommand(TOGGLE_LINK_COMMAND, url)) return false;
  }
  $addUpdateTag(PASTE_TAG);
  return true;
}

export function externalClipboardData(
  event: ClipboardEvent | InputEvent | KeyboardEvent
) {
  const data = 'clipboardData' in event ? event.clipboardData : null;
  if (
    !data ||
    data.files.length ||
    data.types.includes('application/x-lexical-editor') ||
    $isEventFromEmbeddedInput(event)
  )
    return null;
  return data;
}

export function pastedWebUrl(
  event: ClipboardEvent | InputEvent | KeyboardEvent
) {
  const data = externalClipboardData(event);
  if (!data) return null;
  const url = data.getData('text/plain').trim();
  return isWebUrl(url) ? url : null;
}

export function registerLinkPaste(editor: LexicalEditor) {
  return editor.registerCommand(
    PASTE_COMMAND,
    (event) => {
      const url = pastedWebUrl(event);
      if (!url || !$pasteWebUrl(editor, url)) return false;
      event.preventDefault();
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}
