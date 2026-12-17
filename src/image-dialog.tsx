import { Button, Input, Label, Modal, TextField } from '@heroui/react';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import {
  type EditorImage,
  type ImageUploader,
  imageSource,
} from './image-source.ts';
import { ImageSubmitButton } from './image-submit-button.tsx';

export const ImageUploadContext = createContext<ImageUploader | undefined>(
  undefined
);

interface ImageSource {
  src: string;
  file?: File;
}

interface ImageFieldsProps {
  initial?: EditorImage;
  source: ImageSource;
  busy: boolean;
  onChange: (source: ImageSource) => void;
  error: string;
}

function ImageSourceField({
  source: { file, src },
  initial,
  busy,
  onChange,
}: ImageFieldsProps) {
  const embedded = initial?.src === src && src.startsWith('data:');
  const upload = useContext(ImageUploadContext);
  const { image } = useEditorMessages();
  const fileInput = useRef<HTMLInputElement>(null);
  if (file || embedded) {
    return (
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="truncate">{file?.name ?? image.embedded}</span>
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
        <Input placeholder={image.urlPlaceholder} autoFocus />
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

function useImageSubmit({ onApply, onClose }: ImageDialogProps) {
  const upload = useContext(ImageUploadContext);
  const { image } = useEditorMessages();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  // React 19 releases the form ref on unmount, including editor resets.
  const formRef = useCallback((form: HTMLFormElement | null) => {
    if (form) return () => request.current?.abort();
  }, []);

  const cancel = () => {
    request.current?.abort();
    onClose();
  };

  async function submit(src: string, altText: string, file?: File) {
    if (request.current) return;
    setError('');
    let value = src;
    if (file && !upload) return;
    if (file && upload) {
      const controller = new AbortController();
      request.current = controller;
      setBusy(true);
      try {
        value = await upload(file, controller.signal);
        if (controller.signal.aborted) return;
      } catch {
        if (!controller.signal.aborted) setError(image.uploadFailed);
        return;
      } finally {
        request.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    const url = imageSource(value);
    if (!url) {
      setError(image.invalidUrl);
      return;
    }
    onApply({ src: url, altText: altText.trim() });
    onClose();
  }

  return { busy, error, setError, formRef, cancel, submit };
}

interface ImageDialogProps {
  initial?: EditorImage;
  initialFile?: File;
  onApply: (image: EditorImage) => void;
  onClose: () => void;
}

export function ImageDialog(props: ImageDialogProps) {
  const { image } = useEditorMessages();
  const title = props.initial ? image.editTitle : image.insertTitle;
  return (
    <Modal
      isOpen
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog aria-label={title} className="gap-4">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{title}</Modal.Heading>
            </Modal.Header>
            <ImageForm {...props} />
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

export function ImageFields(props: ImageFieldsProps) {
  const { image } = useEditorMessages();
  const { initial, busy, error } = props;
  return (
    <Modal.Body className="flex flex-col gap-4">
      <ImageSourceField {...props} />
      <TextField
        name="alt"
        defaultValue={initial?.altText}
        isReadOnly={busy}
        fullWidth
      >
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
  const { initial, initialFile } = props;
  const [source, setSource] = useState<ImageSource>({
    src: initial?.src ?? '',
    file: initialFile,
  });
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
        initial={initial}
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
          initial={initial}
        />
      </Modal.Footer>
    </form>
  );
}
