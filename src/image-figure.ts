import { imageFigure } from './image-layout.ts';
import type { EditorImage } from './image-source.ts';

/**
 * Writes the width and alignment the shared classes read. With `previous` it
 * writes only what changed: a finished upload must not reset the width of an
 * image that is being resized.
 */
export function layOutFigure(
  figure: HTMLElement,
  image: EditorImage,
  previous?: EditorImage
): void {
  const { attributes, style } = imageFigure(image);
  const before = previous && imageFigure(previous);
  for (const name of Object.keys(attributes) as (keyof typeof attributes)[]) {
    const value = attributes[name];
    if (before && before.attributes[name] === value) continue;
    if (value === undefined) figure.removeAttribute(name);
    else figure.setAttribute(name, value);
  }
  for (const name of Object.keys(style) as (keyof typeof style)[]) {
    const value = style[name];
    if (before && before.style[name] === value) continue;
    if (value === undefined) figure.style.removeProperty(name);
    else figure.style.setProperty(name, value);
  }
}
