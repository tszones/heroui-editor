import { ImageOff } from 'lucide-react';
import { useEditorMessages } from './editor-messages.tsx';
import type { EditorImage } from './image-source.ts';
import { formatMessage } from './message-format.ts';

/** Shown when the image failed to load: explains why and keeps the alt text. */
export function ImageUnavailable({
  image,
  reason,
}: {
  image: EditorImage;
  /** Replaces "could not be loaded" when the cause is known. */
  reason?: string;
}) {
  const { image: labels } = useEditorMessages();
  const failed = reason ?? labels.couldNotLoad;
  return (
    <div
      role="img"
      aria-label={
        image.altText && !reason
          ? formatMessage(labels.altCouldNotLoad, { alt: image.altText })
          : failed
      }
      className="flex min-h-16 flex-col justify-center gap-1 rounded-lg border border-separator bg-surface-secondary px-4 py-3 text-sm wrap-anywhere"
    >
      <span className="flex items-center gap-2 font-medium text-foreground">
        <ImageOff className="size-4 shrink-0 text-muted" />
        {failed}
      </span>
      {image.altText ? <span>{image.altText}</span> : null}
      {image.src ? (
        <span className="text-xs text-muted break-all">
          <bdi dir="ltr">{image.src}</bdi>
        </span>
      ) : null}
    </div>
  );
}
