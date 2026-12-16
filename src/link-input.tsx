import { Button } from '@heroui/react';
import { useState } from 'react';

import { useEditorMessages } from './editor-messages.tsx';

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
      <input
        // biome-ignore lint/a11y/noAutofocus: opening the editor is an explicit request to type a URL
        autoFocus
        type="url"
        value={value}
        placeholder={link.placeholder}
        aria-label={link.label}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            if (canApply) onApply(value);
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            onCancel();
          }
        }}
        className="min-w-0 flex-1 rounded-md border border-separator bg-field px-2 py-1 text-[0.8125rem] text-foreground placeholder:text-muted focus:border-focus focus:outline-none"
      />
      <Button
        type="button"
        size="sm"
        variant="primary"
        isDisabled={!canApply}
        onPress={() => {
          if (canApply) onApply(value);
        }}
      >
        {link.apply}
      </Button>
      {initialUrl ? (
        <Button type="button" size="sm" variant="ghost" onPress={onRemove}>
          {link.remove}
        </Button>
      ) : null}
      <Button type="button" size="sm" variant="ghost" onPress={onCancel}>
        {link.cancel}
      </Button>
    </div>
  );
}
