import { Button, Label, Modal, TextField, useLocale } from '@heroui/react';
import { useContext, useRef, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { ImageSubmitButton } from './image-submit-button.tsx';
import { ImageUploadContext } from './image-upload-context.ts';
import { Input } from './text-input.tsx';
import { type ImageDialogProps, useImageSubmit } from './use-image-submit.ts';

interface ImageFieldsProps {
  src: string;
  busy: boolean;
  onChange: (src: string) => void;
  /** Puts the chosen file into the document at once. */
  onFile: (file: File, form: HTMLFormElement | null) => void;
  error: string;
}

function ImageSourceField({ src, busy, onChange, onFile }: ImageFieldsProps) {
  const upload = useContext(ImageUploadContext);
  const { image } = useEditorMessages();
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <>
      <TextField name="source" value={src} onChange={onChange} fullWidth>
        <Label>{image.urlLabel}</Label>
        <Input dir="ltr" placeholder={image.urlPlaceholder} autoFocus />
      </TextField>
      {upload ? (
        <>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="w-fit rounded-md"
            isDisabled={busy}
            onPress={() => fileInput.current?.click()}
          >
            {image.chooseFile}
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            aria-hidden="true"
            tabIndex={-1}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) onFile(file, event.target.form);
            }}
          />
        </>
      ) : null}
    </>
  );
}

export function ImageDialog(props: ImageDialogProps) {
  const { image, table } = useEditorMessages();
  const { direction } = useLocale();
  return (
    <Modal.Backdrop
      isOpen
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <Modal.Container>
        <Modal.Dialog
          dir={direction}
          aria-label={image.insertTitle}
          className="gap-4"
        >
          <Modal.CloseTrigger aria-label={table.closeDialog} />
          <Modal.Header>
            <Modal.Heading>{image.insertTitle}</Modal.Heading>
          </Modal.Header>
          <ImageForm {...props} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export function ImageFields(props: ImageFieldsProps) {
  const { image } = useEditorMessages();
  const { busy, error } = props;
  return (
    <Modal.Body className="flex flex-col gap-4">
      <ImageSourceField {...props} />
      <TextField name="alt" isReadOnly={busy} fullWidth>
        <Label>{image.altLabel}</Label>
        <Input placeholder={image.altPlaceholder} />
      </TextField>
      {error ? (
        <p role="alert" className="text-sm text-danger-soft-foreground">
          {error}
        </p>
      ) : null}
    </Modal.Body>
  );
}

export function ImageForm(props: ImageDialogProps) {
  const { image } = useEditorMessages();
  const [src, setSrc] = useState('');
  const { busy, error, setError, formRef, cancel, submit, insert } =
    useImageSubmit(props);
  return (
    <form
      ref={formRef}
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void submit(src, altText(event.currentTarget));
      }}
    >
      <ImageFields
        src={src}
        busy={busy}
        onChange={(next) => {
          setSrc(next);
          setError('');
        }}
        onFile={(file, form) => insert(file, altText(form))}
        error={error}
      />
      <Modal.Footer>
        <Button variant="ghost" onPress={cancel}>
          {image.cancel}
        </Button>
        <ImageSubmitButton busy={busy} disabled={!src.trim()} />
      </Modal.Footer>
    </form>
  );
}

const altText = (form: HTMLFormElement | null) =>
  form ? String(new FormData(form).get('alt') ?? '') : '';
