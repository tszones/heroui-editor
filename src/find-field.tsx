import { TextField } from '@heroui/react';
import type { RefObject } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { isComposingKey } from './ime.ts';
import { Input } from './text-input.tsx';
import type { FindMatches } from './use-find-matches.ts';

export function FindField({
  find,
  input,
}: {
  find: Pick<FindMatches, 'text' | 'search' | 'move'>;
  input: RefObject<HTMLInputElement | null>;
}) {
  const { find: labels } = useEditorMessages();
  return (
    <TextField
      aria-label={labels.findLabel}
      value={find.text}
      onChange={find.search}
      className="min-w-0 flex-1 basis-24"
    >
      <Input
        ref={input}
        autoFocus
        placeholder={labels.findPlaceholder}
        className="w-full"
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={(event) => {
          if (isComposingKey(event) || event.key !== 'Enter') return;
          event.preventDefault();
          find.move(event.shiftKey ? -1 : 1);
        }}
      />
    </TextField>
  );
}
