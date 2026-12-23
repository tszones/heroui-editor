import { $getState, $setState, createState } from 'lexical';
import type { ImageNode } from './image-node.tsx';

const uploadState = createState('herouiUpload', {
  parse: (value) => (typeof value === 'string' ? value : ''),
});

/** Id of the upload whose address this image waits for. */
export const $getUploadId = (image: ImageNode): string =>
  $getState(image, uploadState);

export const $setUploadId = <T extends ImageNode>(image: T, id: string): T =>
  $setState(image, uploadState, id);
