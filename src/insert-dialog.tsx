import {
  Button,
  Checkbox,
  Label,
  Modal,
  TextArea,
  TextField,
  useLocale,
} from '@heroui/react';
import { useState } from 'react';
import { AnnotationDialog } from './annotation-dialog.tsx';
import type { Entry } from './annotations.ts';
import { DictationFields } from './dictation.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { parseEmbed } from './embed-url.ts';
import { useEmojiNames } from './emoji-names.ts';
import { EquationFields } from './equation-editor.tsx';
import { isComposingKey } from './ime.ts';
import type { InsertAction } from './insert-actions.ts';
import { findEmoji } from './suggestions.ts';
import { Input } from './text-input.tsx';

type Submit = (value: string, inline?: boolean) => void;

export function localMinute(now: Date) {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function DateFields({ insert }: { insert: Submit }) {
  const { writing } = useEditorMessages();
  const [date, setDate] = useState(() => localMinute(new Date()));
  const [withTime, setWithTime] = useState(true);
  const value = withTime ? date : date.slice(0, 10);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (value) insert(value.replace('T', ' '));
      }}
    >
      <Modal.Body className="flex flex-col gap-3">
        <Input
          type={withTime ? 'datetime-local' : 'date'}
          aria-label={writing.date}
          fullWidth
          autoFocus
          required
          value={value}
          onChange={(event) => {
            const next = event.target.value;
            setDate(
              withTime || !next ? next : next + (date.slice(10) || 'T00:00')
            );
          }}
        />
        <Checkbox isSelected={withTime} onChange={setWithTime}>
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>

            <Label>{writing.includeTime}</Label>
          </Checkbox.Content>
        </Checkbox>
      </Modal.Body>
      <Modal.Footer>
        <Button type="submit" isDisabled={!value}>
          {writing.insert}
        </Button>
      </Modal.Footer>
    </form>
  );
}

function EmbedFields({ insert }: { insert: Submit }) {
  const { writing } = useEditorMessages();
  const [url, setUrl] = useState('');
  const [error, setError] = useState(false);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const source = parseEmbed(url);
        if (!source) return setError(true);
        insert(source.url);
      }}
    >
      <Modal.Body>
        <TextField
          fullWidth
          value={url}
          isInvalid={error}
          onChange={(value) => {
            setUrl(value);
            setError(false);
          }}
        >
          <Label>{writing.embedUrl}</Label>
          <Input dir="ltr" inputMode="url" autoFocus />
        </TextField>
        {error && (
          <p role="alert" className="mt-2 text-sm text-danger-soft-foreground">
            {writing.invalidEmbed}
          </p>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button type="submit" isDisabled={!url.trim()}>
          {writing.insert}
        </Button>
      </Modal.Footer>
    </form>
  );
}

function FootnoteFields({ insert }: { insert: Submit }) {
  const { writing, footnote } = useEditorMessages();
  const [note, setNote] = useState('');
  const value = note.trim();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (value) insert(value);
      }}
    >
      <Modal.Body>
        <TextField
          fullWidth
          value={note}
          onChange={setNote}
          isRequired
          aria-label={footnote.text}
        >
          <Label>{footnote.text}</Label>
          <TextArea
            autoFocus
            rows={3}
            onKeyDown={(event) => {
              if (
                isComposingKey(event) ||
                event.key !== 'Enter' ||
                event.shiftKey
              )
                return;
              event.preventDefault();
              if (value) event.currentTarget.closest('form')?.requestSubmit();
            }}
          />
        </TextField>
      </Modal.Body>
      <Modal.Footer>
        <Button type="submit" isDisabled={!value}>
          {writing.insert}
        </Button>
      </Modal.Footer>
    </form>
  );
}

function EmojiPicker({ insert }: { insert: Submit }) {
  const { writing } = useEditorMessages();
  const { names, ask } = useEmojiNames();
  const [query, setQuery] = useState('');
  const matches = findEmoji(query.trim(), names);
  return (
    <Modal.Body className="flex flex-col gap-3">
      <Input
        fullWidth
        autoFocus
        aria-label={writing.searchEmoji}
        placeholder={writing.searchEmoji}
        value={query}
        onFocus={ask}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(2.5rem,1fr))] gap-1">
        {matches.map(({ name, own, text }) => (
          <Button
            key={name}
            variant="ghost"
            className="w-full text-xl"
            isIconOnly
            aria-label={own ?? name}
            onPress={() => insert(text)}
          >
            {text}
          </Button>
        ))}
      </div>
      {!matches.length && (
        <output className="text-sm text-muted">{writing.noResults}</output>
      )}
    </Modal.Body>
  );
}

const fields = {
  footnote: FootnoteFields,
  dictation: DictationFields,
  equation: EquationFields,
  emoji: EmojiPicker,
  date: DateFields,
  embed: EmbedFields,
};

export function InsertDialog({
  action,
  insert,
  close,
  selectedText,
}: {
  action: InsertAction;
  selectedText?: string;
  insert: (value: string | Entry, inline?: boolean) => void;
  close: () => void;
}) {
  const { writing, table, footnote } = useEditorMessages();
  const { direction } = useLocale();
  if (action === 'ruby' || action === 'poll' || action === 'review')
    return (
      <AnnotationDialog
        kind={action}
        selectedText={selectedText}
        save={insert}
        close={close}
      />
    );
  const Fields = fields[action];
  const label = action === 'footnote' ? footnote.label : writing[action];
  return (
    <Modal.Backdrop
      isOpen
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Modal.Container>
        <Modal.Dialog dir={direction} aria-label={label} className="gap-4">
          <Modal.CloseTrigger aria-label={table.closeDialog} />
          <Modal.Header>
            <Modal.Heading>{label}</Modal.Heading>
          </Modal.Header>
          <Fields insert={insert} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
