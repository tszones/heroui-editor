'use client';

import {
  EmptyDocument,
  type EmptyDocumentActions,
  useEditorMessages,
} from 'heroui-editor';
import { FileDown } from 'lucide-react';
import { useState } from 'react';

function DropArea({ open }: EmptyDocumentActions) {
  const { empty: labels } = useEditorMessages();
  const [isOver, setOver] = useState(false);
  const [hasFailed, setFailed] = useState(false);
  const read = async (files: FileList | null) => {
    setOver(false);
    const [file] = files ?? [];
    if (file) setFailed(!(await open(file)));
  };
  return (
    <label
      data-over={isOver || undefined}
      className="flex h-full cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border p-6 text-center transition-colors hover:bg-default/50 has-focus-visible:border-focus data-over:border-foreground data-over:bg-default motion-reduce:transition-none"
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void read(event.dataTransfer.files);
      }}
    >
      <FileDown aria-hidden="true" className="size-8 text-muted" />
      <span className="text-lg font-medium">{labels.openFile}</span>
      {hasFailed ? (
        <span role="alert" className="text-sm text-foreground">
          {labels.wrongFile}
        </span>
      ) : null}
      <input
        type="file"
        accept=".md,.markdown,.txt,text/plain,text/markdown"
        className="sr-only"
        onChange={(event) => {
          void read(event.target.files);
          event.target.value = '';
        }}
      />
    </label>
  );
}

/** Drop a Markdown or text file on the page, or press it to choose one. */
export function EmptyFile() {
  return (
    <EmptyDocument className="absolute inset-x-5 top-20 bottom-5">
      {(actions) => <DropArea {...actions} />}
    </EmptyDocument>
  );
}
