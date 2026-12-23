import type { LexicalEditor } from 'lexical';
import { demandStore } from './demand-store.ts';
import { askBeforeWriting, whenLoaded } from './when-loaded.ts';

/** Keys, captions, files and uploads of pictures. */
export const imageWriting = demandStore(() => import('./image-writing.ts'));

export function registerImageWritingOnDemand(
  editor: LexicalEditor
): () => void {
  const stopAsking = askBeforeWriting(editor, imageWriting.warm);
  const stop = whenLoaded(imageWriting, (part) =>
    part.registerImageWriting(editor)
  );
  return () => {
    stopAsking();
    stop();
  };
}
