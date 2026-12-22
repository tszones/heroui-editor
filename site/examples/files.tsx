import { Editor, type FileUploader, UploadError } from 'heroui-editor';

const limit = 8 * 1024 * 1024;

/** This demo keeps files inside the document. No files leave the browser. */
export const readLocalFile: FileUploader = (file, signal, onProgress) =>
  new Promise((resolve, reject) => {
    signal.throwIfAborted();
    if (file.size > limit) {
      reject(new UploadError(`${file.name} > 8 MB`));
      return;
    }
    const reader = new FileReader();
    const cancel = () => reader.abort();
    signal.addEventListener('abort', cancel, { once: true });
    reader.onprogress = ({ loaded, total }) => onProgress(loaded / total);
    reader.onloadend = () => {
      signal.removeEventListener('abort', cancel);
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(reader.error ?? signal.reason);
    };
    // Only a video keeps its type. Everything else is stored as a download.
    const type = file.type.startsWith('video/')
      ? file.type
      : 'application/octet-stream';
    reader.readAsDataURL(new Blob([file], { type }));
  });

export default function FilesExample() {
  return <Editor uploadFile={readLocalFile} className="h-96" />;
}
