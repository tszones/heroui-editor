import { TextField } from '@heroui/react';
import type { KeyboardEvent } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { useFind, useFindField } from './find-panel.tsx';
import { isComposingKey } from './ime.ts';
import { Input } from './text-input.tsx';

function onEnter(event: KeyboardEvent, run: (backward: boolean) => void) {
  if (isComposingKey(event) || event.key !== 'Enter') return;
  event.preventDefault();
  run(event.shiftKey);
}

interface FindInputProps {
  /** Around the field, for its width. */
  className?: string;
  inputClassName?: string;
}

/** The search text. Enter goes to the next match, Shift+Enter back. */
export function FindInput({ className, inputClassName }: FindInputProps) {
  const { find: labels } = useEditorMessages();
  const { query, setQuery, next, previous } = useFind();
  const { focus, autoFocus } = useFindField();
  return (
    <TextField
      // The find shortcut asks for the field again: focus and select it.
      key={focus}
      aria-label={labels.findLabel}
      autoFocus={autoFocus}
      value={query}
      onChange={setQuery}
      className={className}
    >
      <Input
        placeholder={labels.findPlaceholder}
        className={inputClassName}
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={(event) =>
          onEnter(event, (backward) => (backward ? previous() : next()))
        }
      />
    </TextField>
  );
}

/** The new text. Enter replaces the current match. */
export function ReplaceInput({ className, inputClassName }: FindInputProps) {
  const { find: labels } = useEditorMessages();
  const { replacement, setReplacement, replace } = useFind();
  return (
    <TextField
      aria-label={labels.replaceWith}
      value={replacement}
      onChange={setReplacement}
      className={className}
    >
      <Input
        placeholder={labels.replaceWith}
        className={inputClassName}
        onKeyDown={(event) => onEnter(event, replace)}
      />
    </TextField>
  );
}
