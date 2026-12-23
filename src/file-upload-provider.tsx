import { type ReactNode, useState } from 'react';
import { demandPart } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';
import { FilePickerContext } from './file-commands.ts';
import type { FileUploader } from './file-source.ts';

// Editors without `uploadFile` never download the upload code.
const FileUploads = demandPart(
  demandStore(() => import('./file-uploads.tsx')),
  (part) => part.default,
  { name: ({ slash }) => slash.file }
);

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
        <FileUploads uploader={uploader} images={images} onReady={setReady} />
      ) : null}
      {children}
    </FilePickerContext.Provider>
  );
}
