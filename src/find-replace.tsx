import { Button, ToggleButton } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import {
  CaseSensitive,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  X,
} from 'lucide-react';
import { type KeyboardEvent, type RefObject, useRef, useState } from 'react';

import { cn } from './cn.ts';
import { closeFind, findSession } from './find-command.ts';
import { type FindMatches, useFindMatches } from './use-find-matches.ts';

const inputClass =
  'min-w-0 flex-1 rounded-md border border-separator bg-field px-2 py-1 text-[0.8125rem] text-foreground placeholder:text-muted focus:border-focus focus:outline-none';

function Results({ find }: { find: FindMatches }) {
  const { count, index } = find;
  return (
    <>
      <output
        className="px-1 text-xs tabular-nums text-muted"
        aria-live="polite"
      >
        {find.text ? (count ? `${index + 1} of ${count}` : 'No matches') : null}
      </output>
      <ToggleButton
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label="Match case"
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
        aria-label="Previous match"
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
        aria-label="Next match"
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
  const [replacement, setReplacement] = useState('');
  return (
    <div className="mt-1 flex items-center gap-1 @md:ps-9">
      <input
        aria-label="Replace with"
        placeholder="Replace with"
        className={inputClass}
        value={replacement}
        onChange={(event) => setReplacement(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
          event.preventDefault();
          find.replace(replacement, false);
        }}
      />
      <Button
        size="sm"
        variant="secondary"
        aria-disabled={!find.count}
        className={find.count ? '' : 'opacity-50'}
        onPress={() => find.replace(replacement, false)}
      >
        Replace
      </Button>
      <Button
        size="sm"
        variant="primary"
        aria-disabled={!find.count}
        className={find.count ? '' : 'opacity-50'}
        onPress={() => find.replace(replacement, true)}
      >
        Replace all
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
  return (
    <Button
      size="sm"
      variant="ghost"
      isIconOnly
      aria-label="Toggle replace"
      aria-expanded={expanded}
      onPress={() => onToggle(!expanded)}
    >
      {expanded ? (
        <ChevronDown className="size-4" />
      ) : (
        <ChevronRight className="size-4" />
      )}
    </Button>
  );
}

function FindField({
  find,
  input,
}: {
  find: FindMatches;
  input: RefObject<HTMLInputElement | null>;
}) {
  return (
    <input
      ref={input}
      // biome-ignore lint/a11y/noAutofocus: the user explicitly requested document search
      autoFocus
      aria-label="Find"
      placeholder="Find"
      className={cn(inputClass, 'basis-24')}
      value={find.text}
      onFocus={(event) => event.target.select()}
      onChange={(event) => find.search(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
        event.preventDefault();
        find.move(event.shiftKey ? -1 : 1);
      }}
    />
  );
}

function onPanelKeyDown(
  event: KeyboardEvent,
  close: () => void,
  input: RefObject<HTMLInputElement | null>
) {
  if (event.nativeEvent.isComposing) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    close();
  } else if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === 'f'
  ) {
    event.preventDefault();
    input.current?.select();
  }
}

function SearchPanel({
  text,
  replace,
  focus,
}: {
  text: string;
  replace: boolean;
  focus: number;
}) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const find = useFindMatches(editor, text);
  const [expanded, setExpanded] = useState(replace);
  const input = useRef<HTMLInputElement>(null);
  const close = () => closeFind(editor);
  return (
    <search
      ref={find.mark}
      aria-label="Find in document"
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
        <div className="ms-auto flex shrink-0 items-center gap-0.5">
          <Results find={find} />
          <Button
            size="sm"
            variant="ghost"
            isIconOnly
            aria-label="Close find"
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

export function FindReplace() {
  const session = useLexicalSubscription(findSession);
  return session ? (
    <SearchPanel
      key={session.id}
      text={session.text}
      replace={session.replace}
      focus={session.focus}
    />
  ) : null;
}
