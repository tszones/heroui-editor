import { Button, Input, Label, Modal, TextField } from '@heroui/react';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import {
  type EditorImage,
  type ImageUploader,
  imageSource,
} from './image-source.ts';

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
  if (file || embedded) {
    return (
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="truncate">{file?.name ?? 'Embedded image'}</span>
        <Button
          size="sm"
          variant="ghost"
          isDisabled={busy}
          onPress={() => onChange({ src: '' })}
        >
          Change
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
        <Label>Image URL</Label>
        <Input placeholder="https://…" autoFocus />
      </TextField>
      {upload ? (
        <label className="flex flex-col gap-1 text-sm">
          Or choose a file
          <input
            type="file"
            accept="image/*"
            className="w-full text-muted file:rounded-md file:bg-default file:px-3 file:py-1.5 file:text-foreground"
            onChange={(event) =>
              onChange({ src, file: event.target.files?.[0] })
            }
          />
        </label>
      ) : null}
    </>
  );
}

function useImageSubmit({ onApply, onClose }: ImageDialogProps) {
  const upload = useContext(ImageUploadContext);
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
        if (!controller.signal.aborted)
          setError('Upload failed. Try again or use an image URL.');
        return;
      } finally {
        request.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    const url = imageSource(value);
    if (!url) {
      setError('Use an HTTP or HTTPS image URL or a path starting with /.');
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
  const title = props.initial ? 'Edit image' : 'Insert image';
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

function ImageFields(props: ImageFieldsProps) {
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
        <Label>Alt text</Label>
        <Input placeholder="Describe the image" />
      </TextField>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </Modal.Body>
  );
}

function ImageForm(props: ImageDialogProps) {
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
          Cancel
        </Button>
        <Button
          type="submit"
          isPending={busy}
          isDisabled={!source.file && !source.src.trim()}
        >
          {busy ? 'Uploading…' : initial ? 'Save' : 'Insert'}
        </Button>
      </Modal.Footer>
    </form>
  );
}
