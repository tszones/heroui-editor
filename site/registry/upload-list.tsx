'use client';

import { Button, ProgressBar } from '@heroui/react';
import {
  EditorPanel,
  type ImageUploadItem,
  type ImageUploadsState,
  useEditorMessages,
  useImageUploads,
} from 'heroui-editor';
import { useLexicalComposerContext } from 'heroui-editor/runtime';
import { Check, CircleAlert, RotateCw, X } from 'lucide-react';

function Row({
  upload: { key, name, preview, progress, status },
  retry,
  dismiss,
}: { upload: ImageUploadItem } & Pick<ImageUploadsState, 'retry' | 'dismiss'>) {
  const { upload: labels } = useEditorMessages();
  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <img
        src={preview}
        alt=""
        className="size-10 shrink-0 rounded-lg object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{name}</p>
        {status === 'uploading' ? (
          <ProgressBar
            aria-label={name}
            size="sm"
            value={(progress ?? 0) * 100}
            isIndeterminate={progress === undefined}
            className="mt-1.5"
          >
            <ProgressBar.Track>
              <ProgressBar.Fill className="bg-foreground" />
            </ProgressBar.Track>
          </ProgressBar>
        ) : (
          <p className="flex items-center gap-1 text-xs text-muted">
            {status === 'failed' ? (
              <CircleAlert
                aria-hidden="true"
                className="size-3.5 text-danger"
              />
            ) : null}
            {status === 'failed' ? labels.failed : labels.done}
          </p>
        )}
      </div>
      {status === 'failed' ? (
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={`${labels.retry}: ${name}`}
          onPress={() => retry(key)}
        >
          <RotateCw aria-hidden="true" className="size-4" />
        </Button>
      ) : null}
      {status === 'done' ? (
        <Check aria-label={labels.done} className="me-2 size-4" />
      ) : (
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={`${labels.cancel}: ${name}`}
          onPress={() => dismiss(key)}
        >
          <X aria-hidden="true" className="size-4" />
        </Button>
      )}
    </li>
  );
}

/** Every file in a card in the corner, each with its own progress. */
export function UploadList() {
  const { upload: labels } = useEditorMessages();
  const [editor] = useLexicalComposerContext();
  const { items, retry, dismiss } = useImageUploads(editor, {
    dismissAfter: 2500,
  });
  if (items.length === 0) return null;
  return (
    <EditorPanel
      side="float"
      data-editor-overlay=""
      aria-label={labels.label}
      className="absolute end-3 bottom-3 w-80 max-w-[calc(100%-1.5rem)] rounded-2xl border border-separator bg-overlay py-1.5 text-overlay-foreground shadow-overlay"
    >
      <ul className="max-h-56 overflow-y-auto [scrollbar-width:thin]">
        {items.map((upload) => (
          <Row
            key={upload.key}
            upload={upload}
            retry={retry}
            dismiss={dismiss}
          />
        ))}
      </ul>
    </EditorPanel>
  );
}
