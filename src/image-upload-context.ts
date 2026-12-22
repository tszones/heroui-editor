import { createContext } from 'react';
import type { ImageUploader } from './image-source.ts';

export const ImageUploadContext = createContext<ImageUploader | undefined>(
  undefined
);
