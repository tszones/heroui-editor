import { lazy, type ReactNode, Suspense, useState } from 'react';
import { FilePickerContext } from './file-commands.ts';
import type { FileUploader } from './file-source.ts';

// Editors without `uploadFile` never download the upload code.
const FileUploads = lazy(() => import('./file-uploads.tsx'));

export function FileUploadProvider({
  uploader,
  images,
  children,
}: {
  uploader?: FileUploader;
  images: boolean;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);
  return (
    <FilePickerContext.Provider value={ready}>
      {uploader ? (
        <Suspense>
          <FileUploads uploader={uploader} images={images} onReady={setReady} />
        </Suspense>
      ) : null}
      {children}
    </FilePickerContext.Provider>
  );
}
