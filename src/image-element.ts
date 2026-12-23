import type { EditorImage } from './image-source.ts';

export function imageElement(image: EditorImage): HTMLElement {
  const element = document.createElement('img');
  element.setAttribute('src', image.src);
  element.alt = image.altText;
  if (image.width && image.height) {
    element.setAttribute('width', String(image.width));
    element.setAttribute('height', String(image.height));
  }
  return element;
}
