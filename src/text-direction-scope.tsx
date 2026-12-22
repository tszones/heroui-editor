import { useLocale } from '@heroui/react';
import { useCallback } from 'react';
import { registerTextDirection } from './editor-text-direction.ts';
import { useEditorComposer } from './use-editor-instance.ts';

/** Each block follows its own letters, and an empty one the interface. */
export function TextDirection() {
  const editor = useEditorComposer();
  const { direction } = useLocale();
  const base = direction === 'rtl' ? 'rtl' : 'ltr';
  const mark = useCallback(
    (marker: HTMLElement | null) =>
      marker ? registerTextDirection(editor, base) : undefined,
    [editor, base]
  );
  return <span ref={mark} hidden />;
}
