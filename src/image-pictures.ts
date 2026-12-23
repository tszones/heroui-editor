import type { LightboxPicture } from './image-lightbox.tsx';

function readPicture(image: HTMLImageElement): LightboxPicture {
  const caption = image.closest('figure')?.querySelector('figcaption');
  return {
    src: image.currentSrc || image.src,
    alt: image.alt,
    caption: caption?.innerText.trim() ?? '',
  };
}

/** Every picture around this one that can be enlarged. A linked one follows its link. */
export function readPictures(from: Element) {
  const own = from.closest('figure')?.querySelector('img');
  if (!own) return null;
  const document = from.closest('[data-lexical-editor], [data-editor-reader]');
  const all = document?.querySelectorAll<HTMLImageElement>(
    '[data-image-frame] img, [data-image-zoom] img'
  );
  const images = [...(all ?? [])].filter((image) => !image.closest('a'));
  const start = images.indexOf(own);
  return start < 0
    ? { pictures: [readPicture(own)], start: 0 }
    : { pictures: images.map(readPicture), start };
}
