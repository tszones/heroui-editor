'use client';

import {
  EditorPanel,
  type ImageUploadItem,
  useEditorMessages,
  useImageUploads,
} from 'heroui-editor';
import { useLexicalComposerContext } from 'heroui-editor/runtime';
import { Check, RotateCw, X } from 'lucide-react';

const icons = { uploading: X, done: Check, failed: RotateCw };

/** The ring closes around the button while the file goes up. */
function Ring({ progress = 0.08 }: { progress?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      className="absolute inset-0 -rotate-90"
      fill="none"
      strokeWidth="3"
    >
      <circle cx="18" cy="18" r="16" className="stroke-white/35" />
      <circle
        cx="18"
        cy="18"
        r="16"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - progress}
        strokeLinecap="round"
        className="stroke-white transition-[stroke-dashoffset] motion-reduce:transition-none"
      />
    </svg>
  );
}

function Thumbnail({
  upload: { name, preview, progress, status },
  onPress,
}: {
  upload: ImageUploadItem;
  onPress: () => void;
}) {
  const { upload: labels } = useEditorMessages();
  const Icon = icons[status];
  const actions = {
    uploading: labels.cancel,
    done: labels.done,
    failed: `${labels.failed} ${labels.retry}`,
  };
  return (
    <button
      type="button"
      aria-label={`${actions[status]}: ${name}`}
      disabled={status === 'done'}
      className="relative block size-24 cursor-pointer overflow-hidden rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 disabled:cursor-default"
      onClick={onPress}
    >
      <img src={preview} alt="" className="size-full object-cover" />
      <span className="absolute inset-0 bg-black/45" />
      <span
        className={`absolute inset-0 m-auto grid size-11 place-items-center rounded-full ${status === 'failed' ? 'bg-danger text-danger-foreground' : 'text-white'}`}
      >
        {status === 'uploading' ? <Ring progress={progress} /> : null}
        <Icon aria-hidden="true" className="size-5" />
      </span>
    </button>
  );
}

/** The pictures themselves in a row, with a ring that fills. */
export function UploadThumbnails() {
  const { upload: labels } = useEditorMessages();
  const [editor] = useLexicalComposerContext();
  const { items, retry, dismiss } = useImageUploads(editor, {
    dismissAfter: 2500,
  });
  if (items.length === 0) return null;
  return (
    <EditorPanel
      side="bottom"
      aria-label={labels.label}
      className="flex shrink-0 gap-3 overflow-x-auto border-t border-separator bg-surface p-3 [scrollbar-width:thin]"
    >
      {items.map((upload) => (
        <Thumbnail
          key={upload.key}
          upload={upload}
          onPress={() =>
            upload.status === 'failed' ? retry(upload.key) : dismiss(upload.key)
          }
        />
      ))}
    </EditorPanel>
  );
}
