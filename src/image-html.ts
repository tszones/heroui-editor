import { $appendNodeToHTML } from '@lexical/html';
import type { LexicalEditor } from 'lexical';
import { $filledCaption } from './image-caption.ts';
import { hasImageLayout, imagePercent } from './image-layout.ts';
import type { ImageNode } from './image-node.tsx';
import type { EditorImage } from './image-source.ts';

const margins = {
  start: 'margin-inline:0 auto',
  center: 'margin-inline:auto',
  end: 'margin-inline:auto 0',
};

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
  if (!hasImageLayout(image) && !caption) return picture;
  const { displayWidth, align, link } = image;
  const sized = displayWidth !== undefined;
  const width = sized ? `${imagePercent(displayWidth)}%` : 'fit-content';
  const figure = document.createElement('figure');
  figure.setAttribute('data-image-width', sized ? String(displayWidth) : '');
  if (align) figure.setAttribute('data-image-align', align);
  figure.setAttribute(
    'style',
    `width:${width};max-width:100%;${margins[align ?? 'start']}`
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
