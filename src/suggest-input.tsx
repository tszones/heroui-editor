import { Button, Input, TextField } from '@heroui/react';
import { useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { isComposingKey } from './ime.ts';

/** Edits a copy of the selected words and hands back the proposed text. */
export function SuggestInput({
  initialText,
  onSubmit,
  onCancel,
}: {
  initialText: string;
  onSubmit: (text: string) => void;
  onCancel: () => void;
}) {
  const { diff, link } = useEditorMessages();
  const [value, setValue] = useState(initialText);
  const canSubmit = value !== initialText;
  const submit = () => {
    if (canSubmit) onSubmit(value);
  };

  return (
    <div className="flex w-full min-w-0 flex-wrap items-center gap-1.5">
      <TextField value={value} onChange={setValue} className="min-w-0 flex-1">
        <Input
          autoFocus
          type="text"
          aria-label={diff.suggestLabel}
          className="w-full"
          onFocus={(event) => event.currentTarget.select()}
          onKeyDown={(event) => {
            if (isComposingKey(event)) return;
            if (event.key === 'Enter') {
              event.preventDefault();
              submit();
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              onCancel();
            }
          }}
        />
      </TextField>
      <Button
        type="button"
        size="sm"
        className="h-8 rounded-md"
        isDisabled={!canSubmit}
        onPress={submit}
      >
        {diff.suggest}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-8 rounded-md"
        onPress={onCancel}
      >
        {link.cancel}
      </Button>
    </div>
  );
}
