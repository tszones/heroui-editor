import { useContext } from 'react';
import { ImageUploadContext } from './image-upload-context.ts';
import { type FilePicker, usePicker } from './use-file-picker.ts';

/**
 * Pictures for a block of your own, stored with the `uploadImage` of the
 * editor. Undefined without `uploadImage` and in `DocumentReader`.
 */
export function useImagePicker(
  onDone: (addresses: string[]) => void,
  isSingle = false
): FilePicker | undefined {
  const upload = useContext(ImageUploadContext);
  return usePicker(upload, { accept: 'image/*', isSingle }, onDone);
}
