import { Button, TextField } from '@heroui/react';
import { useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { isComposingKey } from './ime.ts';
import { inlineField } from './inline-field.ts';
import { Input } from './text-input.tsx';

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
  const { suggestions, link } = useEditorMessages();
  const [value, setValue] = useState(initialText);
  const canSubmit = value !== initialText;
  const submit = () => {
    if (canSubmit) onSubmit(value);
  };

  return (
    <div className={inlineField.row}>
      <TextField
        aria-label={suggestions.suggestLabel}
        value={value}
        onChange={setValue}
        className={inlineField.field}
      >
        <Input
          autoFocus
          type="text"
          className={inlineField.input}
          onFocus={(event) => event.currentTarget.select()}
          onKeyDown={(event) => {
            if (isComposingKey(event)) return;
            if (event.key === 'Enter') {
              event.preventDefault();
              submit();
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              // A dialog around the editor closes with the next Escape.
              event.stopPropagation();
              onCancel();
            }
          }}
        />
      </TextField>
      <Button
        type="button"
        size="sm"
        className={inlineField.button}
        isDisabled={!canSubmit}
        onPress={submit}
      >
        {suggestions.suggest}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className={inlineField.button}
        onPress={onCancel}
      >
        {link.cancel}
      </Button>
    </div>
  );
}
