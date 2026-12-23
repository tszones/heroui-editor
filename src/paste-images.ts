import { imageSource } from './image-source.ts';

/** Where sites keep the real address while a placeholder is in `src`. */
const deferredSources = [
  'data-src',
  'data-original',
  'data-actualsrc',
  'data-lazy-src',
];

function readSource(value: string | null): string | null {
  if (!value) return null;
  return imageSource(value.startsWith('//') ? `https:${value}` : value);
}

function findSource(image: HTMLImageElement): string | null {
  // GitHub serves images through a proxy and keeps the original here.
  const original = readSource(image.getAttribute('data-canonical-src'));
  if (original) return original;
  const source = readSource(image.getAttribute('src'));
  if (source && !source.startsWith('data:')) return source;
  for (const name of deferredSources) {
    const deferred = readSource(image.getAttribute(name));
    if (deferred) return deferred;
  }
  return source;
}

function readSize(image: HTMLImageElement, side: 'width' | 'height'): number {
  const size = image.style[side] || image.getAttribute(side) || '';
  // `2in` is a picture, `2px` is not.
  return /^[\d.\s]+(?:px)?$/.test(size) ? Number.parseFloat(size) : Number.NaN;
}

/** One-pixel and hidden images report that someone read the page. */
function isTracker(image: HTMLImageElement): boolean {
  return (
    readSize(image, 'width') <= 2 ||
    readSize(image, 'height') <= 2 ||
    image.style.display === 'none' ||
    image.style.visibility === 'hidden'
  );
}

/** Sites draw emoji as small images inside a sentence. */
function isEmoji(image: HTMLImageElement): boolean {
  return (
    /(?:^|[\s_-])(?:emoji|smiley)/i.test(image.className) &&
    image.alt.trim() !== ''
  );
}

export function importImages(document: Document): void {
  for (const image of document.body.querySelectorAll('img')) {
    if (isEmoji(image)) {
      image.replaceWith(image.alt);
      continue;
    }
    const source = isTracker(image) ? null : findSource(image);
    if (source) image.setAttribute('src', source);
    else image.remove();
  }
}
