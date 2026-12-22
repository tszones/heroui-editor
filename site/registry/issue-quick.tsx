'use client';

import { Button } from '@heroui/react';
import {
  type AttachmentUploader,
  BlockEditor,
  BlockToolbarRow,
  BlockTools,
  type ComposerMessage,
  type ComposerOptions,
  checkLists,
  links,
  lists,
  useAttachments,
  useComposer,
} from 'heroui-editor/blocks';
import { useLexicalComposerContext } from 'heroui-editor/runtime';
import { AttachButton, AttachmentList, SendError } from './composer-controls';
import {
  IssueProgress,
  type IssueTemplate,
  IssueTemplates,
  IssueTitle,
  useTitleDraft,
} from './issue-parts';

export interface IssueQuickLabels {
  title: string;
  description: string;
  templates: string;
  progress: string;
  submit: string;
}

const english: IssueQuickLabels = {
  title: 'What needs doing?',
  description: 'Add details',
  templates: 'Start from a template',
  progress: 'Tasks done',
  submit: 'Add',
};

const blocks = [lists, checkLists, links];

function Title({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (title: string) => void;
}) {
  const [editor] = useLexicalComposerContext();
  return (
    <div className="px-4 pt-4">
      <IssueTitle
        label={label}
        value={value}
        className="text-lg leading-7"
        onChange={onChange}
        onEnter={() => editor.focus()}
      />
    </div>
  );
}

function Actions({
  labels,
  ...options
}: ComposerOptions &
  Required<Pick<ComposerOptions, 'attachments'>> & {
    labels: IssueQuickLabels;
  }) {
  const composer = useComposer(options);
  return (
    <>
      <SendError composer={composer} />
      <div className="flex items-center gap-1 p-2">
        <AttachButton accept="image/*" attachments={options.attachments} />
        <BlockToolbarRow>
          <BlockTools blocks={[checkLists]} />
        </BlockToolbarRow>
        <div className="ms-auto flex items-center gap-3">
          <IssueProgress label={labels.progress} />
          <Button
            size="sm"
            isDisabled={!composer.canSend}
            isPending={composer.isSending}
            onPress={composer.send}
          >
            {labels.submit}
          </Button>
        </div>
      </div>
    </>
  );
}

/**
 * A small card for writing something down before it is forgotten. Screenshots
 * stay below the text. Ctrl+Enter or ⌘+Enter adds it.
 */
export function IssueQuick({
  onCreate,
  upload,
  draft = 'issue-quick',
  templates,
  labels = english,
}: {
  /** Reject to keep everything and show that it was not sent. */
  onCreate: (
    issue: ComposerMessage & { title: string },
    signal: AbortSignal
  ) => unknown;
  /** Stores a file and returns its address. */
  upload?: AttachmentUploader;
  /** Keeps unsent text under this name. */
  draft?: string;
  templates?: readonly IssueTemplate[];
  labels?: IssueQuickLabels;
}) {
  const [title, setTitle] = useTitleDraft(draft);
  const attachments = useAttachments({ upload });
  return (
    <BlockEditor
      aria-label={labels.description}
      blocks={blocks}
      placeholder={labels.description}
      className="max-h-[min(32rem,70svh)] rounded-2xl bg-surface text-surface-foreground data-dropping:border-accent data-dropping:bg-accent-soft"
      contentClassName="min-h-20 px-4 py-2 text-[0.9375rem] leading-6 sm:px-4"
      toolbar={<Title label={labels.title} value={title} onChange={setTitle} />}
    >
      <IssueTemplates
        className="px-4 pb-1"
        label={labels.templates}
        templates={templates}
      />
      <AttachmentList
        attachments={attachments}
        className="shrink-0 px-4 pt-2"
      />
      <Actions
        attachments={attachments}
        clearOn="success"
        draft={draft}
        isDisabled={title.trim() === ''}
        labels={labels}
        sendOn="mod-enter"
        onSend={async (message, signal) => {
          await onCreate({ ...message, title: title.trim() }, signal);
          setTitle('');
        }}
      />
    </BlockEditor>
  );
}
