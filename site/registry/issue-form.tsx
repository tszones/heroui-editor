'use client';

import { Button, InputGroup, Label, TextField } from '@heroui/react';
import type { ImageUploader } from 'heroui-editor';
import {
  BlockEditor,
  BlockToolbarRow,
  BlockTools,
  type ComposerMessage,
  checkLists,
  codeBlocks,
  FormatButtons,
  headings,
  imagesWithUpload,
  links,
  lists,
  useComposer,
} from 'heroui-editor/blocks';
import { useState } from 'react';
import { SendError } from './composer-controls';
import {
  IssueProgress,
  type IssueTemplate,
  IssueTemplates,
  useTitleDraft,
} from './issue-parts';

export interface IssueFormLabels {
  title: string;
  description: string;
  templates: string;
  progress: string;
  submit: string;
}

const english: IssueFormLabels = {
  title: 'Title',
  description: 'Description',
  templates: 'Start from a template',
  progress: 'Tasks done',
  submit: 'Create issue',
};

function Footer({
  title,
  draft,
  labels,
  templates,
  onSubmit,
}: {
  title: string;
  draft?: string;
  labels: IssueFormLabels;
  templates?: readonly IssueTemplate[];
  onSubmit: (message: ComposerMessage, signal: AbortSignal) => unknown;
}) {
  const composer = useComposer({
    draft,
    sendOn: 'mod-enter',
    clearOn: 'success',
    isDisabled: title.trim() === '',
    onSend: onSubmit,
  });
  return (
    <>
      <SendError composer={composer} />
      <div className="flex min-h-14 items-center gap-3 border-t border-separator px-3 py-2">
        <IssueTemplates label={labels.templates} templates={templates} />
        <IssueProgress label={labels.progress} />
        <Button
          size="sm"
          className="ms-auto shrink-0"
          isDisabled={!composer.canSend}
          isPending={composer.isSending}
          onPress={composer.send}
        >
          {labels.submit}
        </Button>
      </div>
    </>
  );
}

/**
 * A form with a labelled title and a description with buttons. Ctrl+Enter or
 * ⌘+Enter creates the issue; both fields survive a reload.
 */
export function IssueForm({
  onCreate,
  upload,
  draft = 'issue',
  templates,
  labels = english,
}: {
  /** Reject to keep everything and show that it was not sent. */
  onCreate: (
    issue: ComposerMessage & { title: string },
    signal: AbortSignal
  ) => unknown;
  /** Stores a picture and returns its address. */
  upload: ImageUploader;
  /** Keeps unsent text under this name. */
  draft?: string;
  templates?: readonly IssueTemplate[];
  labels?: IssueFormLabels;
}) {
  const [title, setTitle] = useTitleDraft(draft);
  const [blocks] = useState(() => [
    headings,
    links,
    lists,
    checkLists,
    codeBlocks,
    imagesWithUpload(upload),
  ]);
  return (
    <div className="flex flex-col gap-5">
      <TextField value={title} onChange={setTitle}>
        <Label>{labels.title}</Label>
        <InputGroup className="border border-separator shadow-surface">
          <InputGroup.Input />
        </InputGroup>
      </TextField>
      <div className="flex flex-col gap-1.5">
        <Label>{labels.description}</Label>
        <BlockEditor
          aria-label={labels.description}
          blocks={blocks}
          placeholder=""
          className="bg-field text-field-foreground transition-colors focus-within:border-foreground/25"
          contentClassName="min-h-52 px-4 py-3 text-[0.9375rem] leading-7 sm:px-4"
          toolbar={
            <BlockToolbarRow className="overflow-x-auto border-b border-separator p-1.5 [scrollbar-width:none]">
              <FormatButtons formats={['bold', 'italic', 'code']} />
              <BlockTools blocks={blocks} />
            </BlockToolbarRow>
          }
        >
          <Footer
            draft={draft}
            labels={labels}
            templates={templates}
            title={title}
            onSubmit={async (message, signal) => {
              await onCreate({ ...message, title: title.trim() }, signal);
              setTitle('');
            }}
          />
        </BlockEditor>
      </div>
    </div>
  );
}
