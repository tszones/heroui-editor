import { Button, Input, TextField } from '@heroui/react';
import { useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { isComposingKey } from './ime.ts';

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
    <div className="flex w-full min-w-0 flex-wrap items-center gap-1.5">
      <TextField value={value} onChange={setValue} className="min-w-0 flex-1">
        <Input
          autoFocus
          type="text"
          placeholder={comments.placeholder}
          aria-label={comments.placeholder}
          className="w-full"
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
        variant="secondary"
        className="h-8 rounded-md"
        isDisabled={!canSubmit}
        onPress={submit}
      >
        {comments.post}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-8 rounded-md"
        onPress={onCancel}
      >
        {comments.cancel}
      </Button>
    </div>
  );
}
