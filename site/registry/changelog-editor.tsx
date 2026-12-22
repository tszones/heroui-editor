'use client';

import { Button, InputGroup, Label, TextField } from '@heroui/react';
import {
  BlockEditor,
  type ComposerOptions,
  codeBlocks,
  headings,
  images,
  links,
  lists,
  useComposer,
} from 'heroui-editor/blocks';
import { useState, useSyncExternalStore } from 'react';
import type { Release } from './changelog-release';
import { SendError } from './composer-controls';

const blocks = [headings, lists, links, codeBlocks, images];

export interface ReleaseEditorLabels {
  version: string;
  date: string;
  title: string;
  notes: string;
  publish: string;
}

const english: ReleaseEditorLabels = {
  version: 'Version',
  date: 'Date',
  title: 'Title',
  notes: 'What changed',
  publish: 'Publish',
};

function today() {
  const now = new Date();
  const local = now.getTime() - now.getTimezoneOffset() * 60_000;
  return new Date(local).toISOString().slice(0, 10);
}

/** A page that is built ahead of time leaves the day open. */
const noDay = () => '';
const never = () => () => {};

function Publish({ label, ...options }: ComposerOptions & { label: string }) {
  const composer = useComposer(options);
  return (
    <div className="flex shrink-0 items-center gap-3 border-t border-separator p-3">
      <div className="min-w-0 flex-1 [&>p]:px-2 [&>p]:pt-0">
        <SendError composer={composer} />
      </div>
      <Button
        isDisabled={!composer.canSend}
        isPending={composer.isSending}
        onPress={composer.send}
      >
        {label}
      </Button>
    </div>
  );
}

/** Version, day, title and notes on one page. Ctrl+Enter or ⌘+Enter publishes. */
export function ChangelogEditor({
  onPublish,
  draft,
  labels = english,
}: {
  /** Reject to keep everything as it is and show that it was not saved. */
  onPublish: (release: Release) => unknown;
  /** Keeps unpublished notes in this browser under this name. */
  draft?: string;
  labels?: ReleaseEditorLabels;
}) {
  const [version, setVersion] = useState('');
  const [chosen, setDate] = useState<string>();
  const day = useSyncExternalStore(never, today, noDay);
  const date = chosen ?? day;
  const [title, setTitle] = useState('');
  const isReady = Boolean(version.trim() && date && title.trim());
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[8rem_11rem_minmax(0,1fr)]">
        <TextField value={version} onChange={setVersion}>
          <Label>{labels.version}</Label>
          <InputGroup>
            <InputGroup.Input autoComplete="off" placeholder="2.4.0" />
          </InputGroup>
        </TextField>
        <TextField type="date" value={date} onChange={setDate}>
          <Label>{labels.date}</Label>
          <InputGroup>
            <InputGroup.Input />
          </InputGroup>
        </TextField>
        <TextField
          className="col-span-2 sm:col-span-1"
          value={title}
          onChange={setTitle}
        >
          <Label>{labels.title}</Label>
          <InputGroup>
            <InputGroup.Input autoComplete="off" />
          </InputGroup>
        </TextField>
      </div>
      <BlockEditor
        aria-label={labels.notes}
        blocks={blocks}
        placeholder={labels.notes}
        className="min-h-64 flex-1 bg-surface text-surface-foreground"
        contentClassName="px-5 sm:px-5"
      >
        <Publish
          clearOn="success"
          draft={draft}
          isDisabled={!isReady}
          label={labels.publish}
          sendOn="mod-enter"
          onSend={async ({ document }) => {
            await onPublish({
              id: version.trim().replace(/[^\w]+/g, '-'),
              version: version.trim(),
              date,
              title: title.trim(),
              document,
            });
            setVersion('');
            setTitle('');
          }}
        />
      </BlockEditor>
    </div>
  );
}
