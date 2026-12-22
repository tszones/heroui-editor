import {
  Button,
  Input,
  Label,
  Modal,
  TextField,
  useLocale,
} from '@heroui/react';
import { useContext, useRef, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { ImageSubmitButton } from './image-submit-button.tsx';
import {
  type ImageDialogProps,
  ImageUploadContext,
  useImageSubmit,
} from './use-image-submit.ts';

export { ImageUploadContext } from './use-image-submit.ts';

interface ImageSource {
  src: string;
  file?: File;
}

interface ImageFieldsProps {
  source: ImageSource;
  busy: boolean;
  onChange: (source: ImageSource) => void;
  error: string;
}

function ImageSourceField({
  source: { file, src },
  busy,
  onChange,
}: ImageFieldsProps) {
  const upload = useContext(ImageUploadContext);
  const { image } = useEditorMessages();
  const fileInput = useRef<HTMLInputElement>(null);
  if (file) {
    return (
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="truncate">{file.name}</span>
        <Button
          size="sm"
          variant="ghost"
          isDisabled={busy}
          onPress={() => onChange({ src: '' })}
        >
          {image.change}
        </Button>
      </div>
    );
  }
  return (
    <>
      <TextField
        name="source"
        value={src}
        onChange={(value) => onChange({ src: value })}
        fullWidth
      >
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
              const next = event.target.files?.[0];
              event.target.value = '';
              if (next) onChange({ src, file: next });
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
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </Modal.Body>
  );
}

export function ImageForm(props: ImageDialogProps) {
  const { image } = useEditorMessages();
  const [source, setSource] = useState<ImageSource>({ src: '' });
  const { busy, error, setError, formRef, cancel, submit } =
    useImageSubmit(props);
  return (
    <form
      ref={formRef}
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const fields = new FormData(event.currentTarget);
        void submit(source.src, String(fields.get('alt') ?? ''), source.file);
      }}
    >
      <ImageFields
        source={source}
        busy={busy}
        onChange={(next) => {
          setSource(next);
          setError('');
        }}
        error={error}
      />
      <Modal.Footer>
        <Button variant="ghost" onPress={cancel}>
          {image.cancel}
        </Button>
        <ImageSubmitButton
          busy={busy}
          disabled={!source.file && !source.src.trim()}
        />
      </Modal.Footer>
    </form>
  );
}
