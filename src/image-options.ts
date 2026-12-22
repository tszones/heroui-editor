import {
  createCommand,
  type LexicalCommand,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { createContext } from 'react';

/** Fields that can take the place of the image toolbar's buttons. */
export type ImageToolbarView = 'tools' | 'alt' | 'link' | 'replace';

interface FieldRequest {
  key: NodeKey;
  view: ImageToolbarView;
}

/** Tells the toolbar of the selected image that a field was asked for. */
export const OPEN_IMAGE_FIELD_COMMAND: LexicalCommand<void> = createCommand(
  'OPEN_IMAGE_FIELD_COMMAND'
);

const requests = new WeakMap<LexicalEditor, FieldRequest>();

/** The first request can come before the toolbar has loaded, so it is kept. */
export function openImageField(
  editor: LexicalEditor,
  request: FieldRequest
): void {
  requests.set(editor, request);
  editor.dispatchCommand(OPEN_IMAGE_FIELD_COMMAND, undefined);
}

export function takeImageField(
  editor: LexicalEditor
): FieldRequest | undefined {
  const request = requests.get(editor);
  requests.delete(editor);
  return request;
}

/** False when the host hides the image toolbar, so nothing points at it. */
export const ImageToolbarContext = createContext(true);
