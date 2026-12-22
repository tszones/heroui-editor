'use client';

import { Button } from '@heroui/react';
import {
  BlockCaption,
  BlockStyleButton,
  BlockStylePreview,
  type CodeBlockStyle,
  type CodeHeaderProps,
  CopyCodeButton,
  toggleCodeLinePrefix,
  useCodeSource,
  useEditorEditable,
  useEditorMessages,
  useLocalizedText,
} from 'heroui-editor';
import { Minus, Plus } from 'lucide-react';

const words = {
  added: { en: 'Mark lines as added', 'zh-CN': '标为新增行' },
  removed: { en: 'Mark lines as removed', 'zh-CN': '标为删除行' },
};
const signs = ['+', '-'];
const isAdded = (line: string) => line.startsWith('+');
const isRemoved = (line: string) => line.startsWith('-');

/** The code after the change: removed lines gone, signs taken off. */
function newVersion(source: string): string {
  const lines = source.split('\n').filter((line) => !isRemoved(line));
  // `git diff` also indents unchanged lines by one column.
  const isPatch = lines.every((line) => !line || /^[+ ]/.test(line));
  const added = lines.filter(isAdded);
  const isSpaced = added.every((line) => line === '+' || line[1] === ' ');
  return lines
    .map((line) => {
      if (isPatch) return line.slice(1);
      if (!isAdded(line)) return line;
      return line.slice(isSpaced ? 2 : 1);
    })
    .join('\n');
}

function Header({ editor, blockKey }: CodeHeaderProps) {
  const text = useLocalizedText();
  const { blockStyles } = useEditorMessages();
  const editable = useEditorEditable();
  const lines = useCodeSource(blockKey).split('\n');
  const added = lines.filter(isAdded).length;
  const removed = lines.filter(isRemoved).length;
  const mark = (sign: string) =>
    toggleCodeLinePrefix(editor, blockKey, sign, signs);
  return (
    <span className="-me-2 mb-1.5 flex h-9 select-none items-center gap-2 font-sans text-xs">
      <BlockCaption
        blockKey={blockKey}
        label={blockStyles.fileName}
        className="-ms-1.5 font-medium text-foreground"
      />
      <span className="flex shrink-0 gap-1.5 font-medium tabular-nums">
        <span className="text-success-soft-foreground">+{added}</span>
        <span className="text-danger-soft-foreground">−{removed}</span>
      </span>
      <span className="ms-auto flex shrink-0 items-center">
        {editable
          ? (
              [
                ['+', words.added, Plus],
                ['-', words.removed, Minus],
              ] as const
            ).map(([sign, label, Icon]) => (
              <Button
                key={sign}
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label={text(label)}
                onPress={() => mark(sign)}
                className="size-8 min-w-8 rounded-md text-muted"
              >
                <Icon aria-hidden="true" className="size-3.5" />
              </Button>
            ))
          : null}
        <BlockStyleButton blockKey={blockKey} />
        <CopyCodeButton compact blockKey={blockKey} />
      </span>
    </span>
  );
}

/** Lines that start with `+` or `-` get a band. Copying takes the new version. */
export const diffCode: CodeBlockStyle = {
  block: 'code',
  id: 'diff',
  label: { en: 'Changes', 'zh-CN': '改动对比' },
  preview: (
    <BlockStylePreview>
      <path
        d="M2 8h42v6H2zM2 17h42v6H2z"
        fill="currentColor"
        fillOpacity=".25"
        stroke="none"
      />
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="M6.5 11h4M6.5 20h4M8.5 18v4M15 11h16M15 20h20" />
    </BlockStylePreview>
  ),
  className:
    'rounded-xl border border-separator bg-surface px-4 pt-1 pb-3 text-foreground [--code-fill:var(--surface)]',
  Header,
  lineMark: (line) => {
    if (isAdded(line)) return { tone: 'added' };
    return isRemoved(line) ? { tone: 'removed' } : null;
  },
  copyText: newVersion,
};
