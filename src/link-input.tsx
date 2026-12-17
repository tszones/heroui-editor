import { Button, Input, TextField } from '@heroui/react';
import { useState } from 'react';

import { useEditorMessages } from './editor-messages.tsx';
import { isComposingKey } from './ime.ts';

/**
 * Inline URL editor used by the toolbar and the floating toolbar. It never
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
    <div className="flex w-full flex-wrap items-center gap-1.5">
      <TextField value={value} onChange={setValue} className="min-w-0 flex-1">
        <Input
          autoFocus
          type="url"
          placeholder={link.placeholder}
          aria-label={link.label}
          className="w-full"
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
        className="h-8 rounded-md"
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
          className="h-8 rounded-md"
          onPress={onRemove}
        >
          {link.remove}
        </Button>
      ) : null}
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
