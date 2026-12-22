import { DRAG_DROP_PASTE } from '@lexical/rich-text';
import type { ImageUploader } from 'heroui-editor';
import {
  $setSelection,
  type LexicalEditor,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { readLocalImage } from '../../lib/playground-image.ts';

/** Sample files that stay where they are, so every state is on the page. */
const held: Record<string, number | 'failed'> = {
  'hill.webp': 0.64,
  'morning.webp': 0.28,
  'path.webp': 'failed',
};

const picture = '/samples/hills.webp';

const never = (signal: AbortSignal) =>
  new Promise<string>((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason));
  });

/** Your own files stay in the page and take about two seconds. */
export const demoUpload: ImageUploader = async (file, signal, onProgress) => {
  const state = held[file.name];
  if (state === 'failed') throw new Error('Sample failure');
  if (state !== undefined) {
    onProgress?.(state);
    return never(signal);
  }
  for (let step = 1; step <= 10; step += 1) {
    await new Promise((resolve) => setTimeout(resolve, 180));
    signal.throwIfAborted();
    onProgress?.(step / 10);
  }
  return readLocalImage(file, signal);
};

/** Drops the sample files on the document. The reader's focus stays where it is. */
export async function dropSamples(editor: LexicalEditor) {
  const response = await fetch(picture);
  const blob = await response.blob();
  const files = Object.keys(held).map(
    (name) => new File([blob], name, { type: 'image/webp' })
  );
  editor.update(
    () => {
      editor.dispatchCommand(DRAG_DROP_PASTE, files);
      $setSelection(null);
    },
    { tag: SKIP_DOM_SELECTION_TAG }
  );
}
