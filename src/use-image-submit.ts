import { createContext, useCallback, useRef, useState } from 'react';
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
  onApply: (image: EditorImage) => void;
  /** Takes a chosen file. It uploads in the document, not in the dialog. */
  onFile: (file: File, altText: string) => void;
  onClose: () => void;
}

/** Reads the size, then hands the image to the document. */
export function useImageSubmit({ onApply, onFile, onClose }: ImageDialogProps) {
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
    if (file) {
      onFile(file, altText.trim());
      onClose();
      return;
    }
    const url = imageSource(src);
    if (!url) {
      setError(image.invalidUrl);
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    const size = await measureImage(url);
    if (controller.signal.aborted) return;
    request.current = null;
    onApply({ src: url, altText: altText.trim(), ...size });
    onClose();
  }

  return { busy, error, setError, formRef, cancel, submit };
}
