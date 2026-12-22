import { type ImageFigure, imageFigure } from './image-layout.ts';
import type { ImageNode } from './image-node.tsx';
import { $rowPlace } from './image-row.ts';

export const $figureOf = (image: ImageNode): ImageFigure =>
  imageFigure(image.getImage(), $rowPlace(image));

const written = new WeakMap<HTMLElement, ImageFigure>();

/**
 * Writes the width and place the shared classes read. It writes only what
 * changed: a finished upload must not reset an image that is being resized.
 * `again` puts everything back after a drag that was given up.
 */
export function layOutFigure(
  figure: HTMLElement,
  next: ImageFigure,
  { again = false } = {}
): void {
  const before = again ? undefined : written.get(figure);
  written.set(figure, next);
  const { attributes, style } = next;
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
