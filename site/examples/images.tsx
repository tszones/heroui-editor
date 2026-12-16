import { Editor, type ImageUploader } from 'heroui-editor';

/** This demo keeps small images inside the document. No files leave the browser. */
export const readLocalImage: ImageUploader = (file, signal) =>
  new Promise((resolve, reject) => {
    if (file.size > 2 * 1024 * 1024) {
      reject(new Error('Choose an image up to 2 MB.'));
      return;
    }
    const reader = new FileReader();
    const cancel = () => reader.abort();
    signal.throwIfAborted();
    signal.addEventListener('abort', cancel, { once: true });
    reader.onloadend = () => {
      signal.removeEventListener('abort', cancel);
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(reader.error ?? signal.reason);
    };
    reader.readAsDataURL(file);
  });

export default function ImagesExample() {
  return (
    <Editor
      uploadImage={readLocalImage}
      placeholder="Type /image or drop a PNG, JPEG, GIF, WebP or AVIF up to 2 MB here."
      className="h-80"
    />
  );
}
