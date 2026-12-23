import { Button, TextField } from '@heroui/react';
import { useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { isComposingKey } from './ime.ts';
import { inlineField } from './inline-field.ts';
import { Input } from './text-input.tsx';

export function CommentComposer({
  onSubmit,
  onCancel,
}: {
  onSubmit: (content: string) => void;
  onCancel: () => void;
}) {
  const { comments } = useEditorMessages();
  const [value, setValue] = useState('');
  const canSubmit = value.trim().length > 0;
  const submit = () => {
    if (canSubmit) onSubmit(value);
  };

  return (
    <div className={inlineField.row}>
      <TextField
        aria-label={comments.placeholder}
        value={value}
        onChange={setValue}
        className={inlineField.field}
      >
        <Input
          autoFocus
          type="text"
          dir={value ? 'auto' : undefined}
          placeholder={comments.placeholder}
          className={inlineField.input}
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
        variant="secondary"
        className={inlineField.button}
        isDisabled={!canSubmit}
        onPress={submit}
      >
        {comments.post}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className={inlineField.button}
        onPress={onCancel}
      >
        {comments.cancel}
      </Button>
    </div>
  );
}
