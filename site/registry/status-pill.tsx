'use client';

import { useLocale } from '@heroui/react';
import {
  EditorPanel,
  type SaveDocument,
  useDocumentStats,
  useEditorMessages,
  useSaveState,
} from 'heroui-editor';
import { useState } from 'react';

/** Replace this with a request to your server, or pass `save`. */
const saveLocally: SaveDocument = (state) =>
  localStorage.setItem('document', JSON.stringify(state));

const dots = {
  saved: 'bg-success',
  waiting: 'bg-warning',
  saving: 'animate-pulse bg-warning motion-reduce:animate-none',
  failed: 'bg-danger',
};

/** One number in the corner. Press it for the next one. */
export function StatusPill({ save = saveLocally }: { save?: SaveDocument }) {
  const { status: labels } = useEditorMessages();
  const { locale } = useLocale();
  const { words, characters } = useDocumentStats();
  const { status, save: saveNow } = useSaveState(save);
  const [shown, setShown] = useState(0);
  const counts = [
    labels.words.replace('{count}', words.toLocaleString(locale)),
    labels.characters.replace('{count}', characters.toLocaleString(locale)),
    labels.minutes.replace(
      '{count}',
      String(Math.max(1, Math.round(words / 230)))
    ),
  ];
  const hasFailed = status === 'failed';
  return (
    <EditorPanel
      side="float"
      aria-label={labels.label}
      className="absolute end-3 bottom-3"
    >
      <button
        type="button"
        data-editor-overlay=""
        className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-separator bg-overlay px-3.5 text-sm text-overlay-foreground tabular-nums shadow-overlay outline-none focus-visible:ring-2 focus-visible:ring-focus"
        onClick={() =>
          hasFailed ? saveNow() : setShown((shown + 1) % counts.length)
        }
      >
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${dots[status]}`}
        />
        {hasFailed ? labels.retry : counts[shown]}
        <output className="sr-only">{labels[status]}</output>
      </button>
    </EditorPanel>
  );
}
