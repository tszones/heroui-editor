'use client';

import { ImageZoom } from './image-zoom.tsx';
import type { ReaderLightboxProps } from './reader-types.ts';

/** Opens the pictures of the document large, one after the other. */
export function ImageLightbox({ children, ...props }: ReaderLightboxProps) {
  return <ImageZoom {...props}>{children}</ImageZoom>;
}
