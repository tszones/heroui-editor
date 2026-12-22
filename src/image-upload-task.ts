import type { ImageUploader } from './image-source.ts';
import type { ImageUpload } from './use-image-upload.ts';

export interface ImageUploadTask extends ImageUpload {
  file: File;
  upload: ImageUploader;
  controller: AbortController;
  /** Stopped because the image was deleted. Undo starts it again. */
  removed?: boolean;
  /** Taken off the list. Undo may still need its address. */
  dismissed?: boolean;
}
