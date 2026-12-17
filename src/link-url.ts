import { $isLinkNode, type LinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link';
import {
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  type BaseSelection,
  type LexicalEditor,
} from 'lexical';
import { $walkNodes } from './selection-text.ts';

const ALLOWED_SCHEMES = new Set(['http', 'https', 'mailto', 'tel', 'sms']);
// C0 controls and DEL, including the tabs/newlines browsers ignore in schemes.
function hasUnsafeChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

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

/**
 * Resolves user-typed link input to an allowed destination. Relative paths
 * (single leading slash or hash) and http(s), mailto, tel and sms are allowed;
 * empty, control-obfuscated or other schemes return an empty string.
 */
export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0 || hasUnsafeChars(trimmed)) return '';
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed);
  if (scheme) {
    if (!ALLOWED_SCHEMES.has(scheme[1].toLowerCase())) return '';
    return trimmed.slice(scheme[0].length).length > 0 ? trimmed : '';
  }
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return '';
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
  return `https://${trimmed}`;
}

/** Applies the same URL policy to already-parsed LinkNodes. */
export function $sanitizeLinks(): void {
  const links: LinkNode[] = [];
  $walkNodes($getRoot(), (node) => {
    if ($isLinkNode(node)) links.push(node);
  });
  for (const link of links) {
    if (!link.isAttached()) continue;
    const url = normalizeUrl(link.getURL());
    if (!url) {
      for (const child of link.getChildren()) link.insertBefore(child);
      link.remove(true);
    } else if (url !== link.getURL()) {
      link.setURL(url);
    }
  }
}

export function applyLink(
  editor: LexicalEditor,
  url: string | null,
  selection?: BaseSelection | null
): void {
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
  editor.dispatchCommand(TOGGLE_LINK_COMMAND, nextUrl);
}

export function captureSelection(editor: LexicalEditor): BaseSelection | null {
  return editor.getEditorState().read(() => $getSelection()?.clone() ?? null);
}
