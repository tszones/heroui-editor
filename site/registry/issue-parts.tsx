'use client';

import { Button, ProgressCircle, TextArea, TextField } from '@heroui/react';
import {
  $isBlankDocument,
  setMarkdown,
  useEditorValue,
  useTaskProgress,
} from 'heroui-editor/blocks';
import { useLexicalComposerContext } from 'heroui-editor/runtime';
import { useCallback, useSyncExternalStore } from 'react';

export interface IssueTemplate {
  id: string;
  name: string;
  /** Markdown that fills the description. */
  content: string;
}

/** Replace these with your own, or pass `templates`. */
export const issueTemplates: IssueTemplate[] = [
  {
    id: 'bug',
    name: 'Bug',
    content:
      '### What happens\n\n- \n\n### What should happen\n\n- \n\n### Steps\n\n1. \n',
  },
  {
    id: 'feature',
    name: 'Feature',
    content: '### Who needs this, and when\n\n- \n\n### Done when\n\n- [ ] \n',
  },
  {
    id: 'task',
    name: 'Task',
    content: '- [ ] First step\n- [ ] Second step\n- [ ] Check it on a phone\n',
  },
];

const PREFIX = 'issue-title:';
const listeners = new Set<() => void>();

/** The title survives a reload, like the description does. */
export function useTitleDraft(name: string) {
  const key = PREFIX + name;
  const subscribe = useCallback((listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);
  const title = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key) ?? '',
    () => ''
  );
  const setTitle = (next: string) => {
    if (next) localStorage.setItem(key, next);
    else localStorage.removeItem(key);
    for (const listener of listeners) listener();
  };
  return [title, setTitle] as const;
}

/** A title that wraps instead of scrolling. Enter goes on to the description. */
export function IssueTitle({
  label,
  value,
  onChange,
  onEnter,
  className = '',
}: {
  label: string;
  value: string;
  onChange: (title: string) => void;
  onEnter: () => void;
  className?: string;
}) {
  return (
    <TextField aria-label={label} value={value} onChange={onChange}>
      <TextArea
        rows={1}
        placeholder={label}
        className={`field-sizing-content min-h-0 w-full resize-none rounded-none border-0 bg-transparent p-0 font-semibold tracking-tight shadow-none outline-none placeholder:text-muted ${className}`}
        onKeyDown={(event) => {
          // Choosing a word with an input method also presses Enter.
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
          event.preventDefault();
          if (!event.metaKey && !event.ctrlKey) onEnter();
        }}
      />
    </TextField>
  );
}

/** Starting points, there while the description is empty. */
export function IssueTemplates({
  templates = issueTemplates,
  label,
  className = '',
}: {
  templates?: readonly IssueTemplate[];
  label: string;
  className?: string;
}) {
  const [editor] = useLexicalComposerContext();
  const isBlank = useEditorValue($isBlankDocument);
  if (!isBlank) return null;
  return (
    <ul aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
      {templates.map(({ id, name, content }) => (
        <li key={id}>
          <Button
            size="sm"
            variant="tertiary"
            onPress={() => void setMarkdown(editor, content)}
          >
            {name}
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** How much of the checklist is done. Nothing without a checklist. */
export function IssueProgress({ label }: { label: string }) {
  const { done, total } = useTaskProgress();
  if (total === 0) return null;
  return (
    <span className="flex items-center gap-2 text-sm text-muted tabular-nums">
      <ProgressCircle
        aria-label={label}
        size="sm"
        color={done === total ? 'success' : 'accent'}
        value={done}
        maxValue={total}
      >
        <ProgressCircle.Track>
          <ProgressCircle.TrackCircle />
          <ProgressCircle.FillCircle />
        </ProgressCircle.Track>
      </ProgressCircle>
      {done}/{total}
    </span>
  );
}
