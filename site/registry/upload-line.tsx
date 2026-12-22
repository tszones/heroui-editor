'use client';

import { Button } from '@heroui/react';
import { EditorPanel, useEditorMessages, useImageUploads } from 'heroui-editor';
import { useLexicalComposerContext } from 'heroui-editor/runtime';

/** One thin line for all files together, across the top. */
export function UploadLine() {
  const { upload: labels } = useEditorMessages();
  const [editor] = useLexicalComposerContext();
  const { items, retry, dismiss } = useImageUploads(editor, {
    dismissAfter: 2500,
  });
  if (items.length === 0) return null;
  const progress =
    items.reduce(
      (sum, { status, progress: sent = 0 }) =>
        sum + (status === 'done' ? 1 : sent),
      0
    ) / items.length;
  const failed = items.filter(({ status }) => status === 'failed');
  const done = items.filter(({ status }) => status === 'done').length;
  const isStuck = failed.length > 0 && failed.length + done === items.length;
  const count = (text: string, value: number) =>
    text
      .replace('{count}', String(value))
      .replace('{total}', String(items.length));
  return (
    <EditorPanel
      side="top"
      aria-label={labels.label}
      className="relative flex min-h-12 shrink-0 items-center gap-2 border-b border-separator bg-surface ps-4 pe-2 text-sm text-surface-foreground"
    >
      <output className="flex-1 tabular-nums">
        {isStuck
          ? count(labels.someFailed, failed.length)
          : count(labels.progress, done)}
      </output>
      {failed.length > 0 ? (
        <Button
          size="sm"
          variant="tertiary"
          onPress={() => {
            for (const { key } of failed) retry(key);
          }}
        >
          {labels.retry}
        </Button>
      ) : null}
      <Button
        size="sm"
        variant="ghost"
        onPress={() =>
          items.forEach(({ key, status }) => {
            if (status !== 'done') dismiss(key);
          })
        }
      >
        {labels.cancel}
      </Button>
      <span
        role="progressbar"
        aria-label={labels.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        className={`absolute inset-x-0 bottom-[-2px] h-[3px] origin-left transition-transform motion-reduce:transition-none rtl:origin-right ${isStuck ? 'bg-danger' : 'bg-foreground'}`}
        style={{ transform: `scaleX(${progress})` }}
      />
    </EditorPanel>
  );
}
