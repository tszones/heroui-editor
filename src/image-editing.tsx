import { Button, Spinner } from '@heroui/react';
import { useContext, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { selectImage } from './image-commands.ts';
import { floatingSide, readBounds, shownWidth } from './image-drag.ts';
import { ImageHandle, type ImageHandleProps } from './image-handle.tsx';
import { ImageToolbarContext, openImageField } from './image-options.ts';
import { type ResizeSide, resizeSides } from './image-resize-math.ts';
import { imageUploads } from './image-upload.ts';
import type { ImageUpload } from './use-image-upload.ts';

interface ImageEditingProps
  extends Pick<
    ImageHandleProps,
    'editor' | 'nodeKey' | 'image' | 'figure' | 'frame'
  > {
  selected: boolean;
  /** The file could not be shown, so there is nothing to resize. */
  failed: boolean;
  upload: ImageUpload | undefined;
}

const chip =
  'absolute start-2 bottom-2 z-10 flex items-center gap-1.5 whitespace-nowrap rounded-md bg-overlay text-overlay-foreground text-xs shadow-overlay';

function UploadStatus({ editor, nodeKey, upload }: ImageEditingProps) {
  const { image: labels } = useEditorMessages();
  if (!upload || upload.status === 'done') return null;
  if (upload.status === 'uploading')
    return (
      <output className={`${chip} px-2 py-1`}>
        <Spinner aria-hidden="true" size="sm" color="current" />
        {labels.uploading}
        {upload.progress === undefined ? null : (
          // Screen readers hear that it began, not every percent.
          <span aria-hidden="true" className="tabular-nums">
            {Math.round(upload.progress * 100)}%
          </span>
        )}
      </output>
    );
  const uploads = imageUploads(editor);
  return (
    <span role="alert" className={`${chip} py-0.5 ps-2 pe-0.5`}>
      {labels.uploadFailed}
      <Button
        size="sm"
        variant="ghost"
        className="h-7 rounded-md px-2 pointer-coarse:h-11"
        onPress={() => uploads.retry(nodeKey)}
      >
        {labels.retry}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="h-7 rounded-md px-2 pointer-coarse:h-11"
        onPress={() => uploads.dismiss(nodeKey)}
      >
        {upload.replaces ? labels.keepCurrent : labels.remove}
      </Button>
    </span>
  );
}

/** Says that the picture has no alt text, and opens the field for it. */
function MissingAlt({ editor, nodeKey }: ImageEditingProps) {
  const { image: labels } = useEditorMessages();
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={labels.addAlt}
      excludeFromTabOrder
      className={`${chip} h-6 min-w-0 px-1.5 font-medium pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5`}
      onPress={() => {
        selectImage(editor, nodeKey);
        openImageField(editor, { key: nodeKey, view: 'alt' });
      }}
    >
      {labels.altBadge}
    </Button>
  );
}

/** Everything that sits on an image while it can be changed. */
export default function ImageEditing(props: ImageEditingProps) {
  const { image, figure, failed, selected, upload } = props;
  const [drag, setDrag] = useState<{
    side: ResizeSide;
    sides: readonly ResizeSide[];
  } | null>(null);
  const hasToolbar = useContext(ImageToolbarContext);
  const fills =
    image.displayWidth === undefined
      ? shownWidth(props) >= readBounds(props).column - 1
      : image.displayWidth === 100;
  const free = floatingSide(figure);
  const sides =
    drag?.sides ?? (free ? [free] : resizeSides(image.align, fills));
  const resizable = !failed && typeof image.displayWidth !== 'string';
  const uploading = upload !== undefined && upload.status !== 'done';
  return (
    <>
      {resizable
        ? sides.map((side) => (
            <ImageHandle
              key={side}
              {...props}
              side={side}
              centered={sides.length === 2}
              tabbable={selected && side === sides[sides.length - 1]}
              dragging={drag?.side === side}
              onDragging={(next) => setDrag(next && { side: next, sides })}
            />
          ))
        : null}
      {uploading ? <UploadStatus {...props} /> : null}
      {hasToolbar && !uploading && !failed && !drag && !image.altText ? (
        <MissingAlt {...props} />
      ) : null}
    </>
  );
}
