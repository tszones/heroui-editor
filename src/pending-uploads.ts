import type { LexicalEditor } from 'lexical';
import { imageUploads } from './image-upload.ts';
import { countRunningUploads } from './upload-store.ts';

/**
 * How many images, videos and files are still on their way. Ask before you
 * submit a form or close the page: the saved document lacks them until then.
 */
export function getPendingUploads(editor: LexicalEditor): number {
  const images = imageUploads(editor).list();
  return (
    images.filter(({ status }) => status === 'uploading').length +
    countRunningUploads(editor)
  );
}
