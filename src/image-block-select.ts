import type { LexicalEditor, NodeKey } from 'lexical';
import { $selectImage } from './image-commands.ts';
import { $getImageNode } from './image-select-query.ts';

/** Selects this block the way a click does. False when it is no image. */
export function selectImage(
  editor: LexicalEditor,
  key: NodeKey | undefined
): boolean {
  const image = key && editor.read(() => $getImageNode(key));
  if (image) editor.update(() => $selectImage(image));
  return Boolean(image);
}
