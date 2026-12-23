'use client';

import { type ImageUploader, useSaveState } from 'heroui-editor';
import {
  BlockEditor,
  type BlockEditorProps,
  checkLists,
  codeBlocks,
  headings,
  imagesWithUpload,
  links,
  lists,
  quotes,
  useEditorMessages,
} from 'heroui-editor/blocks';
import { useLexicalComposerContext } from 'heroui-editor/runtime';
import { useState } from 'react';
import {
  IssueProgress,
  type IssueTemplate,
  IssueTemplates,
  IssueTitle,
} from './issue-parts';

type Document = Parameters<NonNullable<BlockEditorProps['onChange']>>[0];

export interface Issue {
  title: string;
  document: Document;
}

export interface IssuePageLabels {
  title: string;
  description: string;
  templates: string;
  progress: string;
}

const english: IssuePageLabels = {
  title: 'Title',
  description: 'Add a description',
  templates: 'Start from a template',
  progress: 'Tasks done',
};

/** Saves title and text a second after the last key, and says so. */
function Head({
  start,
  onSave,
  labels,
}: {
  start: string;
  onSave: (issue: Issue, signal: AbortSignal) => unknown;
  labels: IssuePageLabels;
}) {
  const [editor] = useLexicalComposerContext();
  const { status: words } = useEditorMessages();
  const [title, setTitle] = useState(start);
  const { status, savedAt, touch } = useSaveState((document, signal) =>
    onSave({ title, document }, signal)
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-6 items-center justify-between gap-4 text-sm">
        <output
          className={
            status === 'failed' ? 'text-danger-soft-foreground' : 'text-muted'
          }
        >
          {status === 'saved' && !savedAt ? null : words[status]}
        </output>
        <IssueProgress label={labels.progress} />
      </div>
      <IssueTitle
        label={labels.title}
        value={title}
        className="text-3xl leading-tight"
        onChange={(next) => {
          setTitle(next);
          touch();
        }}
        onEnter={() => editor.focus()}
      />
    </div>
  );
}

/**
 * An issue as a page: no boxes, only a title and a text. It saves by itself.
 * Screenshots can be pasted or dropped into the text.
 */
export function IssuePage({
  issue,
  onSave,
  upload,
  templates,
  labels = english,
}: {
  issue?: Issue;
  /** Reject to show that it was not saved. */
  onSave: (issue: Issue, signal: AbortSignal) => unknown;
  /** Stores a picture and returns its address. */
  upload: ImageUploader;
  templates?: readonly IssueTemplate[];
  labels?: IssuePageLabels;
}) {
  const [blocks] = useState(() => [
    headings,
    lists,
    checkLists,
    quotes,
    links,
    codeBlocks,
    imagesWithUpload(upload),
  ]);
  return (
    <BlockEditor
      aria-label={labels.description}
      blocks={blocks}
      defaultValue={issue?.document}
      placeholder={labels.description}
      className="[&>[data-editor-head]]:contents min-h-0 overflow-visible rounded-none border-0 bg-transparent text-inherit shadow-none"
      contentClassName="min-h-28 px-0 pt-4 pb-4 sm:px-0"
      toolbar={
        <Head labels={labels} start={issue?.title ?? ''} onSave={onSave} />
      }
    >
      <IssueTemplates label={labels.templates} templates={templates} />
    </BlockEditor>
  );
}
