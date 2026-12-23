import { createContext } from 'react';
import type { FileUploader } from './file-source.ts';
import type { ImageUploader } from './image-source.ts';

export const ImageUploadContext = createContext<ImageUploader | undefined>(
  undefined
);

/** `uploadFile` of the editor, for blocks that take other kinds of files. */
export const FileUploadContext = createContext<FileUploader | undefined>(
  undefined
);
