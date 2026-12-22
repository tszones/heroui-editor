import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { measureImage } from './image-measure.ts';
import {
  type EditorImage,
  type ImageUploader,
  imageSource,
} from './image-source.ts';

export const ImageUploadContext = createContext<ImageUploader | undefined>(
  undefined
);

export interface ImageDialogProps {
  initial?: EditorImage;
  initialFile?: File;
  onApply: (image: EditorImage) => void;
  onClose: () => void;
}

/** Uploads if needed, reads the size, then hands the image to the document. */
export function useImageSubmit({
  initial,
  onApply,
  onClose,
}: ImageDialogProps) {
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
    const next = { src: url, altText: altText.trim() };
    if (initial?.src === url) {
      onApply({ ...initial, ...next });
      onClose();
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    const size = await measureImage(url);
    if (controller.signal.aborted) return;
    request.current = null;
    onApply({ ...next, ...size });
    onClose();
  }

  return { busy, error, setError, formRef, cancel, submit };
}
