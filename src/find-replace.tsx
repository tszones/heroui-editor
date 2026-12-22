import { Button, Input, TextField, ToggleButton } from '@heroui/react';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import {
  CaseSensitive,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  X,
} from 'lucide-react';
import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useRef,
  useState,
} from 'react';
import { hasAnnouncer } from './announce.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { closeFind, findSession } from './find-command.ts';
import { FindField } from './find-field.tsx';
import { isComposingKey } from './ime.ts';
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
    <div className="mt-1 flex items-center gap-1 @md:ps-9 [&_button]:h-8 [&_button]:rounded-md">
      <TextField
        aria-label={labels.replaceWith}
        value={replacement}
        onChange={setReplacement}
        className="min-w-0 flex-1"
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
  } else if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === 'f'
  ) {
    event.preventDefault();
    input.current?.select();
  }
}

export function FindPanel({
  text,
  replace,
  focus,
}: {
  text: string;
  replace: boolean;
  focus: number;
}) {
  const editor = useEditorComposer();
  const { find: labels } = useEditorMessages();
  const editable = useLexicalEditable();
  const find = useFindMatches(editor, text);
  const [expanded, setExpanded] = useState(replace);
  const input = useRef<HTMLInputElement>(null);
  const close = () => closeFind(editor);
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

/** Set by `Editor` when the host brings its own panel or wants none. */
export const FindPanelContext = createContext<ReactNode | boolean>(true);

/** The default find bar. Renders nothing next to a panel of your own. */
export function EditorFindPanel() {
  const panel = useContext(FindPanelContext);
  return panel === true ? <FindBar /> : null;
}

function FindBar() {
  // Lexical's hook below would fail first, with a message of its own.
  useEditorComposer();
  const session = useLexicalSubscription(findSession);
  return session ? (
    <FindPanel
      key={session.id}
      text={session.text}
      replace={session.replace}
      focus={session.focus}
    />
  ) : null;
}
