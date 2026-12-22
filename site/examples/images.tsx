import { $createImageNode, Editor, type ImageUploader } from 'heroui-editor';
import { $createParagraphNode, $getRoot } from 'lexical';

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

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createImageNode({
        src: '/reader/line-width-en.webp',
        altText: 'The same paragraph set in short, medium and long lines',
        width: 1440,
        height: 720,
        displayWidth: 60,
        align: 'center',
        caption: 'The same paragraph in three widths',
      }),
      $createParagraphNode()
    );
}

export default function ImagesExample() {
  return (
    <Editor
      seed={$seed}
      uploadImage={readLocalImage}
      placeholder=""
      className="h-112"
    />
  );
}
