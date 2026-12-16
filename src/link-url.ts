import { $isLinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link';
import {
  $getSelection,
  $isRangeSelection,
  $setSelection,
  type BaseSelection,
  type LexicalEditor,
} from 'lexical';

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

/** Act only on a single, explicit web URL. Other schemes stay plain text. */
export function isWebUrl(text: string): boolean {
  if (!/^https?:\/\/[^\s\\]+$/i.test(text)) return false;
  try {
    const url = new URL(text);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('mailto:')
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function applyLink(
  editor: LexicalEditor,
  url: string | null,
  selection?: BaseSelection | null
): void {
  const nextUrl = url === null ? null : normalizeUrl(url);
  if (selection) {
    // The link input steals focus; restore the range the user selected before
    // the command runs, or the link would be applied to nothing.
    editor.update(() => $setSelection(selection.clone()));
  }
  editor.dispatchCommand(TOGGLE_LINK_COMMAND, nextUrl === '' ? null : nextUrl);
}

export function captureSelection(editor: LexicalEditor): BaseSelection | null {
  return editor.getEditorState().read(() => $getSelection()?.clone() ?? null);
}
