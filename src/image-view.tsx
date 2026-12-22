import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { useLexicalNodeSelection } from '@lexical/react/useLexicalNodeSelection';
import type { LexicalEditor, NodeKey } from 'lexical';
import { lazy, type PointerEvent, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import { imageClasses } from './block-classes.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { type EditorImage, pendingImageSource } from './image-source.ts';
import { ImageUnavailable } from './image-unavailable.tsx';
import { type ImageUpload, useImageUpload } from './use-image-upload.ts';

/** Resizing and upload controls: only a document with an image loads them. */
const ImageEditing = lazy(() => import('./image-editing.tsx'));

/** The local file while it uploads, then the stored address. */
function shownImage(
  image: EditorImage,
  upload: ImageUpload | undefined
): { src: string | null | undefined; width?: number; height?: number } {
  if (upload && upload.status !== 'done')
    return { src: upload.preview, ...upload.size };
  if (image.src !== pendingImageSource) return image;
  return upload?.stored?.src
    ? { ...upload.stored, src: upload.stored.src }
    : { src: null };
}

/** The figure Lexical made. React only fills the frame inside it. */
export function imageElements(editor: LexicalEditor, key: NodeKey) {
  const figure = editor.getElementByKey(key);
  const frame =
    figure?.querySelector<HTMLElement>(':scope > [data-image-frame]') ?? null;
  return { figure, frame };
}

export function ImagePicture({
  image,
  src,
  onFailed,
  linked,
}: {
  image: EditorImage;
  /** Missing for a moment while a local file is measured. */
  src: string | undefined;
  onFailed: () => void;
  linked: boolean;
}) {
  const picture = (
    <img
      src={src}
      alt={image.altText}
      width={image.width}
      height={image.height}
      draggable={false}
      referrerPolicy="no-referrer"
      className={imageClasses.img}
      onError={onFailed}
    />
  );
  return linked ? (
    <a
      href={image.link}
      target="_blank"
      rel="noopener noreferrer"
      className={imageClasses.link}
    >
      {picture}
    </a>
  ) : (
    picture
  );
}

const byMouse = (event: PointerEvent) => event.pointerType !== 'touch';

export function ImageView({
  nodeKey,
  image,
}: {
  nodeKey: NodeKey;
  image: EditorImage;
}) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const [selected] = useLexicalNodeSelection(nodeKey);
  const upload = useImageUpload(editor, nodeKey);
  const messages = useEditorMessages().image;
  const [hovered, setHovered] = useState(false);
  const [broken, setBroken] = useState<string | null>(null);
  const { figure, frame } = imageElements(editor, nodeKey);
  if (!figure || !frame) return null;
  const caption = figure.querySelector(':scope > figcaption');
  if (editable)
    caption?.setAttribute('data-placeholder', messages.captionPlaceholder);
  else caption?.removeAttribute('data-placeholder');
  const shown = shownImage(image, upload);
  const { src } = shown;
  const failed = src === null || (src !== undefined && broken === src);
  const uploading = upload !== undefined && upload.status !== 'done';
  // Some files upload fine but cannot be shown here, such as HEIC photos.
  const reason = uploading
    ? upload.name
    : src === null
      ? messages.uploadUnfinished
      : undefined;
  const active = editable && (selected || hovered || uploading);
  return createPortal(
    <div
      className="contents"
      data-selected={selected || undefined}
      onPointerEnter={(event) => setHovered(byMouse(event))}
      onPointerLeave={() => setHovered(false)}
    >
      {failed ? (
        <ImageUnavailable
          image={reason ? { ...image, src: '' } : image}
          reason={reason}
        />
      ) : (
        <ImagePicture
          image={{ ...image, width: shown.width, height: shown.height }}
          src={src}
          linked={!editable && image.link !== undefined}
          onFailed={() => setBroken(src ?? null)}
        />
      )}
      {selected && editable ? (
        <span
          aria-hidden="true"
          data-image-ring=""
          className="pointer-events-none absolute inset-0 rounded-lg outline-2 outline-offset-1 outline-focus"
        />
      ) : null}
      {active ? (
        <Suspense fallback={null}>
          <ImageEditing
            editor={editor}
            nodeKey={nodeKey}
            image={image}
            figure={figure}
            frame={frame}
            selected={selected}
            failed={failed}
            upload={upload}
          />
        </Suspense>
      ) : null}
    </div>,
    frame
  );
}
