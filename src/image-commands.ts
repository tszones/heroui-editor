import {
  $createNodeSelection,
  $createParagraphNode,
  $isParagraphNode,
  $setSelection,
  HISTORY_MERGE_TAG,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { CONTINUED_EDIT_TAG } from './editor-history.ts';
import { $ensureCaption } from './image-caption.ts';
import { $removeCaption } from './image-caption-remove.ts';
import type { ImageNode } from './image-node.tsx';
import { $rowOf } from './image-row.ts';
import { $getImageNode } from './image-select-query.ts';
import type { EditorImage } from './image-source.ts';

export function $selectImage(image: ImageNode): void {
  const selection = $createNodeSelection();
  selection.add(image.getKey());
  $setSelection(selection);
}

/** The writing line below the image or its row: an empty one that is there already, or a new one. */
export function $continueAfter(image: ImageNode): void {
  const last = $rowOf(image).at(-1) ?? image;
  const next = last.getNextSibling();
  if ($isParagraphNode(next) && next.isEmpty()) next.selectStart();
  else {
    const paragraph = $createParagraphNode();
    last.insertAfter(paragraph);
    paragraph.selectStart();
  }
}

/** One change is one undo step; `merge` adds it to the previous step. */
export function changeImage(
  editor: LexicalEditor,
  key: NodeKey,
  change: (image: ImageNode) => void,
  { merge = false }: { merge?: boolean } = {}
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const image = $getImageNode(key);
      if (image) change(image);
    },
    {
      discrete: true,
      tag: [
        merge ? HISTORY_MERGE_TAG : HISTORY_PUSH_TAG,
        CONTINUED_EDIT_TAG,
        SKIP_SCROLL_INTO_VIEW_TAG,
      ],
    }
  );
}

export const updateImage = (
  editor: LexicalEditor,
  key: NodeKey,
  change: Partial<EditorImage>,
  options?: { merge?: boolean }
) => changeImage(editor, key, (image) => image.setImage(change), options);

export function selectImage(editor: LexicalEditor, key: NodeKey): void {
  changeImage(editor, key, $selectImage, { merge: true });
}

export function removeImage(editor: LexicalEditor, key: NodeKey): void {
  changeImage(editor, key, (image) => {
    image.selectNext();
    image.remove();
  });
  editor.getRootElement()?.focus({ preventScroll: true });
}

/** Opens the caption, or goes back to the one that is there. */
export function editImageCaption(editor: LexicalEditor, key: NodeKey): void {
  // Focus first: focusing an editor puts its last selection back.
  editor.getRootElement()?.focus({ preventScroll: true });
  changeImage(editor, key, (image) => $ensureCaption(image).selectEnd(), {
    merge: true,
  });
}

export function removeImageCaption(editor: LexicalEditor, key: NodeKey): void {
  editor.getRootElement()?.focus({ preventScroll: true });
  changeImage(editor, key, (image) => {
    $removeCaption(image);
    $selectImage(image);
  });
}

const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/svg+xml': 'svg',
};

function fileName(src: string, type: string): string {
  const path = src.startsWith('data:') ? '' : src.replace(/[?#].*$/, '');
  const last = path.slice(path.lastIndexOf('/') + 1);
  if (/\.[a-z0-9]{2,5}$/i.test(last)) {
    try {
      return decodeURIComponent(last);
    } catch {
      return last;
    }
  }
  return `${last || 'image'}.${extensions[type] ?? (type.split('/')[1] || 'png')}`;
}

/** Saves the file. A server that forbids reading it opens it in a new tab. */
export async function downloadImage(src: string): Promise<void> {
  try {
    const response = await fetch(src, { referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error(String(response.status));
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName(src, blob.type);
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } catch {
    window.open(src, '_blank', 'noopener,noreferrer');
  }
}
