import { Button, TextField } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import { useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { isComposingKey } from './ime.ts';
import { inlineField } from './inline-field.ts';
import { SectionOptions, useSectionOptions } from './section-options.tsx';
import { Input } from './text-input.tsx';

function LinkField({
  value,
  onChange,
  sections,
  onEnter,
  onCancel,
}: {
  value: string;
  onChange: (value: string) => void;
  sections: ReturnType<typeof useSectionOptions>;
  onEnter: () => void;
  onCancel: () => void;
}) {
  const { link } = useEditorMessages();
  return (
    <TextField
      aria-label={link.label}
      value={value}
      onChange={onChange}
      className={inlineField.field}
    >
      <Input
        autoFocus
        // Addresses read left to right; the prompt follows the language.
        dir={value && !sections.chosen ? 'ltr' : undefined}
        {...sections.field}
        className={inlineField.input}
        onKeyDown={(event) => {
          if (isComposingKey(event) || sections.onKeyDown(event)) return;
          const act = { Enter: onEnter, Escape: onCancel }[event.key];
          if (!act) return;
          event.preventDefault();
          // A dialog around the editor closes with the next Escape.
          if (event.key === 'Escape') event.stopPropagation();
          act();
        }}
      />
    </TextField>
  );
}

/**
 * Inline URL editor used by the toolbar and the selection toolbar. It never
 * relies on form submission: clicking Apply and pressing Enter do the same
 * thing, and the caller keeps the selection to apply the URL to.
 */
export function LinkInput({
  initialUrl,
  editor,
  onApply,
  onRemove,
  onCancel,
}: {
  initialUrl: string | null;
  /** Offers the headings of its document. */
  editor?: LexicalEditor;
  /** `title` is set for a chosen heading. */
  onApply: (url: string, title?: string) => void;
  onRemove: () => void;
  onCancel: () => void;
}) {
  const { link } = useEditorMessages();
  const [value, setValue] = useState(initialUrl ?? '');
  const canApply = value.trim().length > 0;
  const sections = useSectionOptions(editor, value, initialUrl);
  const apply = () => {
    const { chosen } = sections;
    if (chosen) onApply(chosen.url, chosen.title);
    else if (canApply) onApply(value);
  };

  return (
    <div className={inlineField.row}>
      <LinkField
        value={value}
        onChange={setValue}
        sections={sections}
        onEnter={apply}
        onCancel={onCancel}
      />
      <Button
        type="button"
        size="sm"
        variant="primary"
        className={inlineField.button}
        isDisabled={!canApply}
        onPress={apply}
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
      <SectionOptions
        {...sections}
        onChoose={({ url, title }) => onApply(url, title)}
      />
    </div>
  );
}
