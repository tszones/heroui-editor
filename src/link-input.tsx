import { Button, TextField } from '@heroui/react';
import { useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { isComposingKey } from './ime.ts';
import { inlineField } from './inline-field.ts';
import { Input } from './text-input.tsx';

/**
 * Inline URL editor used by the toolbar and the selection toolbar. It never
 * relies on form submission: clicking Apply and pressing Enter do the same
 * thing, and the caller keeps the selection to apply the URL to.
 */
export function LinkInput({
  initialUrl,
  onApply,
  onRemove,
  onCancel,
}: {
  initialUrl: string | null;
  onApply: (url: string) => void;
  onRemove: () => void;
  onCancel: () => void;
}) {
  const { link } = useEditorMessages();
  const [value, setValue] = useState(initialUrl ?? '');
  const canApply = value.trim().length > 0;

  return (
    <div className={inlineField.row}>
      <TextField
        aria-label={link.label}
        value={value}
        onChange={setValue}
        className={inlineField.field}
      >
        <Input
          autoFocus
          type="url"
          // Addresses read left to right; the prompt follows the language.
          dir={value ? 'ltr' : undefined}
          placeholder={link.placeholder}
          className={inlineField.input}
          onKeyDown={(event) => {
            if (isComposingKey(event)) return;
            if (event.key === 'Enter') {
              event.preventDefault();
              if (canApply) onApply(value);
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
        variant="primary"
        className={inlineField.button}
        isDisabled={!canApply}
        onPress={() => {
          if (canApply) onApply(value);
        }}
      >
        {link.apply}
      </Button>
      {initialUrl ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className={inlineField.button}
          onPress={onRemove}
        >
          {link.remove}
        </Button>
      ) : null}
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
