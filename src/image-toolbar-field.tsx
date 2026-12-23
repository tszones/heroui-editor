import { Button, Input, TextField } from '@heroui/react';
import { useRef, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import type { ImageToolbarView } from './image-field-request.ts';
import { useImageToolbar } from './image-toolbar-context.ts';
import { isComposingKey } from './ime.ts';

const button =
  'h-8 shrink-0 rounded-md [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:h-11';

interface FieldProps {
  label: string;
  placeholder: string;
  initial: string;
  submit: string;
  type?: 'text' | 'url';
  /** The prompt is an address too, so it also reads left to right. */
  dir?: 'ltr';
  /** An empty value can be submitted. */
  allowEmpty?: boolean;
  /** Returns a message when the value cannot be used. */
  onSubmit: (value: string) => string | undefined;
  children?: React.ReactNode;
}

/** One text field in place of the buttons: Enter applies, Escape goes back. */
function InlineField(props: FieldProps) {
  const { show, returnToEditor } = useImageToolbar();
  const { image } = useEditorMessages();
  const [value, setValue] = useState(props.initial);
  const [error, setError] = useState('');
  const usable = props.allowEmpty || value.trim() !== '';
  const back = () => {
    show('tools');
    returnToEditor();
  };
  const submit = () => {
    if (!usable) return;
    const problem = props.onSubmit(value);
    if (problem) setError(problem);
    else back();
  };
  return (
    <div className="flex w-full flex-col gap-1">
      <div className="flex w-full flex-wrap items-center justify-end gap-1.5">
        <TextField
          value={value}
          onChange={(next) => {
            setValue(next);
            setError('');
          }}
          isInvalid={error !== ''}
          className="min-w-44 flex-1"
        >
          <Input
            autoFocus
            type={props.type ?? 'text'}
            // Addresses read left to right, also while they are typed.
            dir={props.type === 'url' && value ? 'ltr' : props.dir}
            aria-label={props.label}
            placeholder={props.placeholder}
            className="w-full [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:h-11"
            onKeyDown={(event) => {
              if (isComposingKey(event)) return;
              if (event.key === 'Enter') submit();
              else if (event.key === 'Escape') back();
              else return;
              event.preventDefault();
              event.stopPropagation();
            }}
          />
        </TextField>
        <Button
          size="sm"
          className={button}
          isDisabled={!usable}
          onPress={submit}
        >
          {props.submit}
        </Button>
        {props.children}
        <Button size="sm" variant="ghost" className={button} onPress={back}>
          {image.cancel}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="px-1 text-danger-soft-foreground text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function AltField() {
  const { image: labels } = useEditorMessages();
  const { image, setAltText } = useImageToolbar();
  return (
    <InlineField
      label={labels.altLabel}
      placeholder={labels.altPlaceholder}
      initial={image.altText}
      submit={labels.save}
      allowEmpty
      onSubmit={(value) => {
        setAltText(value);
        return undefined;
      }}
    />
  );
}

function LinkField() {
  const { image: labels, link } = useEditorMessages();
  const { image, setLink, show, returnToEditor } = useImageToolbar();
  return (
    <InlineField
      type="url"
      label={link.label}
      placeholder={link.placeholder}
      initial={image.link ?? ''}
      submit={link.apply}
      onSubmit={(value) => (setLink(value) ? undefined : labels.invalidLink)}
    >
      {image.link ? (
        <Button
          size="sm"
          variant="ghost"
          className={button}
          onPress={() => {
            setLink(null);
            show('tools');
            returnToEditor();
          }}
        >
          {link.remove}
        </Button>
      ) : null}
    </InlineField>
  );
}

function ReplaceField() {
  const { image: labels } = useEditorMessages();
  const { can, replaceWithUrl, replaceWithFile, show, returnToEditor } =
    useImageToolbar();
  const input = useRef<HTMLInputElement>(null);
  return (
    <InlineField
      type="url"
      dir="ltr"
      label={labels.urlLabel}
      placeholder={labels.urlPlaceholder}
      initial=""
      submit={labels.replace}
      onSubmit={(value) =>
        replaceWithUrl(value) ? undefined : labels.invalidUrl
      }
    >
      {can.upload ? (
        <>
          <Button
            size="sm"
            variant="secondary"
            className={button}
            onPress={() => input.current?.click()}
          >
            {labels.fromDevice}
          </Button>
          <input
            ref={input}
            type="file"
            accept="image/*"
            aria-hidden="true"
            tabIndex={-1}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              replaceWithFile(file);
              show('tools');
              returnToEditor();
            }}
          />
        </>
      ) : null}
    </InlineField>
  );
}

/** The field that replaces the buttons. Remounts for each image and view. */
export function ImageToolbarField({ view }: { view: ImageToolbarView }) {
  const { key } = useImageToolbar();
  if (view === 'alt') return <AltField key={key} />;
  if (view === 'link') return <LinkField key={key} />;
  return <ReplaceField key={key} />;
}
