import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  lazy,
  Suspense,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
} from 'react';
import type { EditorProps } from './editor-config.ts';
import { useBuiltInImage } from './image-insert.tsx';
import { $selectedImage } from './image-query.ts';
import { imageUploads } from './image-upload.ts';
import { ImageUploadContext } from './use-image-submit.ts';

const DefaultImageToolbar = lazy(() => import('./image-toolbar-default.tsx'));

/** Offers the host's storage to images, and loads the built-in toolbar when an image is selected for the first time. */
export function ImageTools({
  toolbar = true,
}: {
  toolbar?: EditorProps['imageToolbar'];
}) {
  const [editor] = useLexicalComposerContext();
  // Hosts pass a new function on most renders; the next file uses the latest.
  const upload = useContext(ImageUploadContext);
  imageUploads(editor).uploader = useBuiltInImage() ? upload : undefined;
  const subscribe = useCallback(
    (notify: () => void) => editor.registerUpdateListener(notify),
    [editor]
  );
  const selected = useSyncExternalStore(
    subscribe,
    () => editor.getEditorState().read(() => $selectedImage() !== null),
    () => false
  );
  const [loaded, setLoaded] = useState(selected);
  if (selected && !loaded) setLoaded(true);
  if (toolbar !== true) return toolbar || null;
  return loaded ? (
    <Suspense fallback={null}>
      <DefaultImageToolbar />
    </Suspense>
  ) : null;
}
