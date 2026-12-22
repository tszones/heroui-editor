import {
  lazy,
  Suspense,
  useCallback,
  useState,
  useSyncExternalStore,
} from 'react';
import type { EditorProps } from './editor-config.ts';
import { $selectedImage } from './image-query.ts';
import { useEditorComposer } from './use-editor-instance.ts';

const DefaultImageToolbar = lazy(() => import('./image-toolbar-default.tsx'));

/** Loads the built-in toolbar when an image is selected for the first time. */
export function ImageTools({
  toolbar = true,
}: {
  toolbar?: EditorProps['imageToolbar'];
}) {
  const editor = useEditorComposer();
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
