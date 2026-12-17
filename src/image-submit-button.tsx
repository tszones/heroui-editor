import { Button, Spinner } from '@heroui/react';
import { useCallback, useId } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import type { EditorImage } from './image-source.ts';

/** Submit button for the image dialog; HeroUI Button isPending has no spinner. */
export function ImageSubmitButton({
  busy,
  disabled = false,
  initial,
}: {
  busy: boolean;
  disabled?: boolean;
  initial?: EditorImage;
}) {
  const { image } = useEditorMessages();
  const statusId = useId();
  const busyRef = useCallback(
    (node: HTMLButtonElement | null) => {
      if (!node) return;
      if (busy) node.setAttribute('aria-busy', 'true');
      else node.removeAttribute('aria-busy');
    },
    [busy]
  );
  return (
    <>
      <Button
        ref={busyRef}
        type="submit"
        isPending={busy}
        isDisabled={disabled}
        data-busy={busy || undefined}
        aria-describedby={busy ? statusId : undefined}
      >
        {busy ? <Spinner aria-hidden="true" size="sm" color="current" /> : null}
        <span>{initial ? image.save : image.insert}</span>
      </Button>
      {busy ? (
        <span id={statusId} className="sr-only">
          {image.uploading}
        </span>
      ) : null}
    </>
  );
}
