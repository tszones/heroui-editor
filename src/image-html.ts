import { $appendNodeToHTML } from '@lexical/html';
import type { LexicalEditor } from 'lexical';
import { $filledCaption } from './image-caption.ts';
import { hasImageLayout, imagePercent, rowShareStyle } from './image-layout.ts';
import type { ImageNode } from './image-node.tsx';
import { $rowPlace } from './image-row.ts';
import type { RowPlace } from './image-row-math.ts';
import type { EditorImage } from './image-source.ts';

const margins = {
  start: 'margin-inline:0 auto',
  center: 'margin-inline:auto',
  end: 'margin-inline:auto 0',
};

/** Space between two images of a row, in px. */
const GAP = 8;

/**
 * Images beside each other. On less than 30rem each takes the whole line: the
 * factor makes the difference to 30rem huge there and negative everywhere else.
 * The negative margin keeps the last one on the line when a page adds spaces.
 */
function rowStyle({ index, count, share }: RowPlace): string {
  const width = `(100% - ${(count - 1) * GAP}px)*${rowShareStyle(share)}`;
  const before = `min(${GAP}px,max(0px,(100% - 30rem)*999))`;
  return [
    'display:inline-block',
    'vertical-align:top',
    `width:calc(${width})`,
    'min-width:min(100%,max(3rem,(30rem - 100%)*999))',
    `margin-inline:${index === 0 ? 0 : before} ${index === count - 1 ? '-1rem' : 0}`,
  ].join(';');
}

function imageElement(image: EditorImage): HTMLElement {
  const element = document.createElement('img');
  element.setAttribute('src', image.src);
  element.alt = image.altText;
  if (image.width && image.height) {
    element.setAttribute('width', String(image.width));
    element.setAttribute('height', String(image.height));
  }
  return element;
}

/**
 * An image without layout stays the bare `<img>` it has always been. The
 * figure carries its look inline, because the page it lands on has no reason
 * to load our styles.
 */
export function $exportImage(
  node: ImageNode,
  editor: LexicalEditor
): HTMLElement {
  const image = node.getImage();
  const caption = $filledCaption(node);
  const picture = imageElement(image);
  const place = $rowPlace(node);
  if (!hasImageLayout(image) && !caption && !place) return picture;
  const { displayWidth, align, link, rowShare } = image;
  const sized = displayWidth !== undefined || place !== undefined;
  const width = sized ? `${imagePercent(displayWidth)}%` : 'fit-content';
  const figure = document.createElement('figure');
  figure.setAttribute('data-image-width', String(displayWidth ?? ''));
  if (align) figure.setAttribute('data-image-align', align);
  if (place) {
    figure.setAttribute('data-image-row', place.index === 0 ? 'first' : 'next');
    if (rowShare) figure.setAttribute('data-image-share', String(rowShare));
  }
  figure.setAttribute(
    'style',
    place
      ? rowStyle(place)
      : `width:${width};max-width:100%;${margins[align ?? 'start']}`
  );
  picture.setAttribute(
    'style',
    `display:block;${sized ? 'width' : 'max-width'}:100%;height:auto`
  );
  if (link) {
    const anchor = document.createElement('a');
    anchor.setAttribute('href', link);
    anchor.appendChild(picture);
    figure.appendChild(anchor);
  } else figure.appendChild(picture);
  if (caption) {
    const text = document.createElement('figcaption');
    if (align && align !== 'start')
      text.setAttribute('style', `text-align:${align}`);
    for (const child of caption.getChildren())
      $appendNodeToHTML(editor, child, text);
    figure.appendChild(text);
  }
  return figure;
}
