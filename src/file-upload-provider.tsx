import { type ReactNode, useLayoutEffect, useState } from 'react';
import { demandPart } from './demand-part.tsx';
import { FilePickerContext } from './file-commands.ts';
import type { FileUploader } from './file-source.ts';
import { fileUploads } from './file-uploads-on-demand.ts';

const FileUploads = demandPart(fileUploads, (part) => part.default);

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
  const takesFiles = Boolean(uploader);
  // Before the text shows, or a file dropped on it at once would find nobody.
  useLayoutEffect(() => {
    if (takesFiles) fileUploads.warm();
  }, [takesFiles]);
  return (
    <FilePickerContext.Provider value={ready}>
      {uploader ? (
        <FileUploads uploader={uploader} images={images} onReady={setReady} />
      ) : null}
      {children}
    </FilePickerContext.Provider>
  );
}
