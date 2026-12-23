import { Button, TextField, ToggleButton } from '@heroui/react';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import {
  CaseSensitive,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  X,
} from 'lucide-react';
import { type KeyboardEvent, type RefObject, useRef, useState } from 'react';
import { hasAnnouncer } from './announcer.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { FindField } from './find-field.tsx';
import { isComposingKey } from './ime.ts';
import { letterOf } from './key-letter.ts';
import { hasCommandKey } from './platform.ts';
import { Input } from './text-input.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { type FindMatches, useFindMatches } from './use-find-matches.ts';
import { useMessageFormat } from './use-message-format.ts';

function Results({ find }: { find: FindMatches }) {
  const editor = useEditorComposer();
  const { find: labels } = useEditorMessages();
  const format = useMessageFormat();
  const { count, index } = find;
  return (
    <>
      <output
        className="px-1 text-xs tabular-nums text-muted"
        aria-live={hasAnnouncer(editor) ? 'off' : 'polite'}
      >
        {find.text
          ? count
            ? format(labels.matchCount, { index: index + 1, count })
            : labels.noMatches
          : null}
      </output>
      <ToggleButton
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label={labels.matchCase}
        isSelected={find.matchCase}
        onChange={find.toggle}
      >
        <CaseSensitive className="size-4" />
      </ToggleButton>
      {/* aria-disabled keeps focus on the button as the count drops to zero. */}
      <Button
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label={labels.previousMatch}
        aria-disabled={!count}
        className={count ? '' : 'opacity-50'}
        onPress={() => find.move(-1)}
      >
        <ChevronUp className="size-4" />
      </Button>
      <Button
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label={labels.nextMatch}
        aria-disabled={!count}
        className={count ? '' : 'opacity-50'}
        onPress={() => find.move(1)}
      >
        <ChevronDown className="size-4" />
      </Button>
    </>
  );
}

function ReplaceRow({ find }: { find: FindMatches }) {
  const { find: labels } = useEditorMessages();
  const [replacement, setReplacement] = useState('');
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1 @md:ps-9 [&_button]:h-8 [&_button]:rounded-md">
      <TextField
        aria-label={labels.replaceWith}
        value={replacement}
        onChange={setReplacement}
        className="min-w-44 flex-1"
      >
        <Input
          placeholder={labels.replaceWith}
          className="w-full"
          onKeyDown={(event) => {
            if (isComposingKey(event) || event.key !== 'Enter') return;
            event.preventDefault();
            find.replace(replacement, false);
          }}
        />
      </TextField>
      <Button
        size="sm"
        variant="secondary"
        aria-disabled={!find.count}
        className={find.count ? '' : 'opacity-50'}
        onPress={() => find.replace(replacement, false)}
      >
        {labels.replace}
      </Button>
      <Button
        size="sm"
        variant="primary"
        aria-disabled={!find.count}
        className={find.count ? '' : 'opacity-50'}
        onPress={() => find.replace(replacement, true)}
      >
        {labels.replaceAll}
      </Button>
    </div>
  );
}

function ReplaceToggle({
  expanded,
  onToggle,
}: {
  expanded: boolean;
  onToggle: (next: boolean) => void;
}) {
  const { find: labels } = useEditorMessages();
  return (
    <Button
      size="sm"
      variant="ghost"
      isIconOnly
      aria-label={labels.toggleReplace}
      aria-expanded={expanded}
      className="size-8 min-w-8 rounded-md"
      onPress={() => onToggle(!expanded)}
    >
      {expanded ? (
        <ChevronDown className="size-4" />
      ) : (
        <ChevronRight className="size-4 rtl:-scale-x-100" />
      )}
    </Button>
  );
}

function onPanelKeyDown(
  event: KeyboardEvent,
  close: () => void,
  input: RefObject<HTMLInputElement | null>
) {
  if (isComposingKey(event)) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    close();
  } else if (hasCommandKey(event) && letterOf(event) === 'f') {
    event.preventDefault();
    input.current?.select();
  }
}

/** The find bar of the editor. For a panel of your own see `FindPanel`. */
export function FindBar({
  text,
  replace,
  focus,
  close,
}: {
  text: string;
  replace: boolean;
  focus: number;
  close: () => void;
}) {
  const editor = useEditorComposer();
  const { find: labels } = useEditorMessages();
  const editable = useLexicalEditable();
  const find = useFindMatches(editor, text, focus);
  const [expanded, setExpanded] = useState(replace);
  const input = useRef<HTMLInputElement>(null);
  return (
    <search
      ref={find.mark}
      aria-label={labels.inDocument}
      onKeyDown={(event) => onPanelKeyDown(event, close, input)}
      className="@container block shrink-0 border-b border-separator px-2 py-1.5"
    >
      <div className="flex flex-wrap items-center gap-0.5">
        {editable ? (
          <ReplaceToggle expanded={expanded} onToggle={setExpanded} />
        ) : null}
        {/* A new focus token remounts the field, restoring focus and selection. */}
        <FindField key={focus} find={find} input={input} />
        {/* Keeps the count and buttons together when the row wraps. */}
        <div className="ms-auto flex shrink-0 items-center gap-0.5 [&_button]:size-8 [&_button]:min-w-8 [&_button]:rounded-md">
          <Results find={find} />
          <Button
            size="sm"
            variant="ghost"
            isIconOnly
            aria-label={labels.close}
            onPress={close}
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>
      {editable && expanded ? <ReplaceRow find={find} /> : null}
    </search>
  );
}
