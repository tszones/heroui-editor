import type { Json } from './json-blocks.ts';

export const video = (
  src: string,
  name: string,
  width: number,
  height: number
): Json => ({
  type: 'video',
  version: 1,
  src,
  name,
  width,
  height,
});

export const attachment = (src: string, name: string, size: number): Json => ({
  type: 'attachment',
  version: 1,
  src,
  name,
  size,
});
