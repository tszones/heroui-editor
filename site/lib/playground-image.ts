import type { ImageUploader } from 'heroui-editor';

/** This page keeps small images inside the document. No files leave the browser. */
export const readLocalImage: ImageUploader = (file, signal) => {
  if (file.size > 2 * 1024 * 1024) {
    return Promise.reject(new Error('Choose an image up to 2 MB.'));
  }
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const abort = () => reader.abort();
    signal.addEventListener('abort', abort, { once: true });
    reader.onloadend = () => {
      signal.removeEventListener('abort', abort);
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(reader.error ?? signal.reason);
    };
    reader.readAsDataURL(file);
  });
};
