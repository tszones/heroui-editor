import {
  Button,
  Label,
  Modal,
  TextArea,
  TextField,
  useLocale,
} from '@heroui/react';
import { useState } from 'react';
import { parseOptions } from './annotation-edit.ts';
import { type Entry, validOptions } from './annotations.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { Input } from './text-input.tsx';

interface Props {
  kind: Entry['kind'];
  initial?: Entry;
  selectedText?: string;
  close: () => void;
  save: (value: Entry) => void;
  remove?: () => void;
}

const textLabels = {
  poll: 'question',
  ruby: 'baseText',
  review: 'reviewText',
} as const;

function EntryForm({ initial, kind, save, remove, selectedText }: Props) {
  const { writing, link } = useEditorMessages();
  const [text, setText] = useState(initial?.text ?? selectedText ?? '');
  const [extra, setExtra] = useState(
    initial?.kind === 'poll'
      ? initial.options.join('\n')
      : initial?.kind === 'ruby'
        ? initial.reading
        : ''
  );
  // Selected text already has its base, so only the reading is missing.
  const toReading = kind === 'ruby' && Boolean(selectedText);
  const options = parseOptions(extra);
  const invalid = kind === 'poll' && !validOptions(options);
  const disabled =
    !text.trim() || invalid || (kind === 'ruby' && !extra.trim());
  const submit = () => {
    if (disabled) return;
    if (kind === 'ruby') return save({ kind, text, reading: extra.trim() });
    if (kind === 'review')
      return save({
        kind,
        text: text.trim(),
        rating: initial?.kind === 'review' ? initial.rating : 0,
      });
    const selected =
      initial?.kind === 'poll'
        ? options.filter((label) => initial.selected.includes(label))
        : [];
    save({ kind, text: text.trim(), options, selected });
  };
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        submit();
      }}
    >
      <Modal.Body className="flex flex-col gap-3">
        <TextField value={text} onChange={setText} fullWidth isRequired>
          <Label>{writing[textLabels[kind]]}</Label>
          {kind === 'review' ? (
            <TextArea autoFocus rows={3} />
          ) : (
            <Input autoFocus={!toReading} />
          )}
        </TextField>
        {kind !== 'review' && (
          <TextField value={extra} onChange={setExtra} fullWidth isRequired>
            <Label>{kind === 'poll' ? writing.choices : writing.reading}</Label>
            {kind === 'poll' ? (
              <TextArea rows={4} />
            ) : (
              <Input autoFocus={toReading} />
            )}
          </TextField>
        )}
        {invalid && extra && (
          <output className="text-sm text-muted">{writing.choiceHelp}</output>
        )}
      </Modal.Body>
      <Modal.Footer>
        {remove && (
          <Button variant="ghost" onPress={remove}>
            {kind === 'ruby' ? writing.removeReading : writing.remove}
          </Button>
        )}
        <Button type="submit" isDisabled={disabled}>
          {initial ? link.apply : writing.insert}
        </Button>
      </Modal.Footer>
    </form>
  );
}

export function AnnotationDialog(props: Props) {
  const { writing, table } = useEditorMessages();
  const { direction } = useLocale();
  const label = writing[props.kind];
  return (
    <Modal.Backdrop
      isOpen
      onOpenChange={(open) => {
        if (!open) props.close();
      }}
    >
      <Modal.Container>
        <Modal.Dialog dir={direction} aria-label={label} className="gap-4">
          <Modal.CloseTrigger aria-label={table.closeDialog} />
          <Modal.Header>
            <Modal.Heading>{label}</Modal.Heading>
          </Modal.Header>
          <EntryForm {...props} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
