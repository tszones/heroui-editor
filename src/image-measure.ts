import { imageSize } from './image-source.ts';

const waitLimit = 2000;

/**
 * Natural size of an image, or nothing when it does not load in time. A slow
 * or broken URL must not stop the writer from inserting the block.
 */
export function measureImage(
  src: string
): Promise<{ width: number; height: number } | undefined> {
  if (typeof Image === 'undefined') return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const image = new Image();
    const done = () => {
      clearTimeout(timer);
      resolve(imageSize(image.naturalWidth, image.naturalHeight));
    };
    const timer = setTimeout(done, waitLimit);
    image.referrerPolicy = 'no-referrer';
    image.onload = done;
    image.onerror = done;
    image.src = src;
  });
}
