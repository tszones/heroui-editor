'use client';

import { Button, useLocale } from '@heroui/react';
import {
  EditorPanel,
  type SaveDocument,
  type SaveStatus,
  useDocumentStats,
  useEditorMessages,
  useSaveState,
} from 'heroui-editor';
import { Check, CircleAlert, CloudUpload } from 'lucide-react';

/** Replace this with a request to your server, or pass `save`. */
const saveLocally: SaveDocument = (state) =>
  localStorage.setItem('document', JSON.stringify(state));

const icons: Record<SaveStatus, typeof Check> = {
  saved: Check,
  waiting: CloudUpload,
  saving: CloudUpload,
  failed: CircleAlert,
};

/** A row below the text: saving on one side, the counts on the other. */
export function StatusLine({ save = saveLocally }: { save?: SaveDocument }) {
  const { status: labels } = useEditorMessages();
  const { locale } = useLocale();
  const { words, characters } = useDocumentStats();
  const { status, save: saveNow } = useSaveState(save);
  const Icon = icons[status];
  return (
    <EditorPanel
      side="bottom"
      aria-label={labels.label}
      className="@container flex min-h-10 shrink-0 flex-wrap items-center gap-x-4 border-t border-separator bg-surface px-4 text-[0.8125rem] text-muted"
    >
      <output className="flex items-center gap-1.5">
        <Icon
          aria-hidden="true"
          className={`size-4 ${status === 'failed' ? 'text-danger' : ''}`}
        />
        {labels[status]}
      </output>
      {status === 'failed' ? (
        <Button size="sm" variant="tertiary" onPress={saveNow}>
          {labels.retry}
        </Button>
      ) : null}
      <span className="ms-auto tabular-nums">
        {labels.words.replace('{count}', words.toLocaleString(locale))}
      </span>
      <span className="tabular-nums @max-md:hidden">
        {labels.characters.replace(
          '{count}',
          characters.toLocaleString(locale)
        )}
      </span>
      <span className="tabular-nums">
        {labels.minutes.replace(
          '{count}',
          String(Math.max(1, Math.round(words / 230)))
        )}
      </span>
    </EditorPanel>
  );
}
