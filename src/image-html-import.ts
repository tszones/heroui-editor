import { $generateNodesFromDOM } from '@lexical/html';
import { $getEditor, type DOMConversion, type DOMConversionMap } from 'lexical';
import { $setCaptionContent } from './image-caption.ts';
import {
  type ImageAlign,
  type ImageLayout,
  type ImageWidth,
  readImageAlign,
  readImageLayout,
  readImageWidth,
} from './image-layout.ts';
import type { ImageNode } from './image-node.tsx';
import { type EditorImage, imageSize, imageSource } from './image-source.ts';

/** Text width assumed for pages that only say how many pixels wide it was. */
const assumedColumn = 720;

type CreateImage = (image: EditorImage) => ImageNode;

const captionSelector = 'figcaption, .wp-caption-text';
/** With one of these inside, the element is not just a picture. */
const otherContent = 'table, video, audio, iframe, pre, hr, svg, input, figure';

const pixels = (value: string | null) => {
  const match = /^\s*(\d+(?:\.\d+)?)(?:px)?\s*$/i.exec(value ?? '');
  return match ? Number(match[1]) : undefined;
};
const percent = (value: string | null) =>
  /^\s*(\d+(?:\.\d+)?)%\s*$/.exec(value ?? '')?.[1];

const pixelWidth = (value: number): ImageWidth | undefined =>
  readImageWidth((value / assumedColumn) * 100);

/** Our own width, then a class, then a percentage, then pixels. */
function widthOf(figure: Element | null, img: HTMLImageElement) {
  const own = figure?.getAttribute('data-image-width');
  if (own != null) return readImageWidth(own);
  const classes = figure?.classList;
  if (classes?.contains('alignwide')) return 'wide';
  if (classes?.contains('alignfull')) return 'full';
  const figureStyle = figure instanceof HTMLElement ? figure.style.width : '';
  const share =
    percent(img.style.width) ??
    percent(img.getAttribute('width')) ??
    percent(figureStyle);
  if (share) return readImageWidth(share);
  const styled = pixels(img.style.width);
  if (styled && !pixels(img.style.height)) return pixelWidth(styled);
  const written = pixels(img.getAttribute('width'));
  return written && !pixels(img.getAttribute('height'))
    ? pixelWidth(written)
    : undefined;
}

const alignNames: Record<string, ImageAlign> = {
  left: 'start',
  right: 'end',
  center: 'center',
  middle: 'center',
};

function alignOf(figure: Element | null, img: HTMLImageElement) {
  const own = readImageAlign(figure?.getAttribute('data-image-align'));
  if (own) return own;
  for (const element of [figure, img]) {
    for (const [name, align] of Object.entries(alignNames))
      if (element?.classList.contains(`align${name}`)) return align;
  }
  const { marginLeft, marginRight, display } = img.style;
  if (marginLeft === 'auto' && marginRight === 'auto' && display === 'block')
    return 'center';
  return alignNames[img.getAttribute('align')?.toLowerCase() ?? ''];
}

/** Notion links every image to itself. That is not a link the writer made. */
function linkOf(
  img: HTMLImageElement,
  src: string,
  figure: Element | null
): string | undefined {
  const href = img.closest('a')?.getAttribute('href');
  if (!href) return undefined;
  // Our own export only has links that somebody made.
  if (figure?.hasAttribute('data-image-width')) return href;
  const file = (url: string) => url.trim().replace(/[?#].*$/, '');
  return file(href) === file(src) ? undefined : href;
}

function readImage(
  img: HTMLImageElement,
  figure: Element | null
): EditorImage | null {
  const src = imageSource(img.getAttribute('src') ?? '');
  if (!src) return null;
  const layout: ImageLayout = readImageLayout({
    displayWidth: widthOf(figure, img),
    align: alignOf(figure, img),
    link: linkOf(img, src, figure),
    row: figure?.getAttribute('data-image-row') === 'next',
    rowShare: figure?.getAttribute('data-image-share'),
  });
  const { width, height } = img.style;
  return {
    src,
    altText: img.getAttribute('alt') ?? '',
    ...(imageSize(img.getAttribute('width'), img.getAttribute('height')) ??
      imageSize(pixels(width), pixels(height))),
    ...layout,
  };
}

/** The picture in an element that holds nothing else, besides a caption. */
function onlyImage(element: Element): HTMLImageElement | null {
  const images = element.querySelectorAll('img');
  if (images.length !== 1 || element.querySelector(otherContent)) return null;
  const caption = element.querySelector(captionSelector)?.textContent ?? '';
  const rest = (element.textContent ?? '').replace(caption, '');
  return rest.trim() === '' ? images[0] : null;
}

/** Word puts the caption in the paragraph after the picture. */
const isWordCaption = (element: Element | null): element is HTMLElement =>
  element?.nodeName === 'P' && element.classList.contains('MsoCaption');

function wordImage(caption: Element): boolean {
  const before = caption.previousElementSibling;
  const img = before?.nodeName === 'P' ? onlyImage(before) : null;
  return Boolean(img && imageSource(img.getAttribute('src') ?? ''));
}

function convertWith(
  create: CreateImage,
  element: Element,
  img: HTMLImageElement
): DOMConversion['conversion'] {
  return () => {
    const image = readImage(img, element);
    if (!image) return null;
    const node = create(image);
    const after = element.nextElementSibling;
    const caption =
      element.querySelector<HTMLElement>(captionSelector) ??
      (element.nodeName === 'P' && isWordCaption(after) ? after : null);
    if (caption) {
      // Hosts with Cloudflare types load a second, incompatible `ParentNode`.
      const content = caption as Node as ParentNode;
      $setCaptionContent(node, $generateNodesFromDOM($getEditor(), content));
    }
    // A node without children: Lexical drops what is left of the element.
    return { node };
  };
}

/** Reads bare images, figures, WordPress, Notion and Word captions. */
export function imageConversions(create: CreateImage): DOMConversionMap {
  const wrapper = (element: HTMLElement): DOMConversion | null => {
    const img = onlyImage(element);
    // An unusable address must not take the caption or the text with it.
    if (!img || !imageSource(img.getAttribute('src') ?? '')) return null;
    return { priority: 1, conversion: convertWith(create, element, img) };
  };
  return {
    img: () => ({
      priority: 0,
      conversion: (element) => {
        const image =
          element instanceof HTMLImageElement ? readImage(element, null) : null;
        return { node: image ? create(image) : null };
      },
    }),
    figure: wrapper,
    div: wrapper,
    p: (element) =>
      isWordCaption(element) && wordImage(element)
        ? { priority: 1, conversion: () => ({ node: null, after: () => [] }) }
        : wrapper(element),
    // Lexical's own link rule has priority 1.
    a: (element) => {
      const rule = wrapper(element);
      return rule && { ...rule, priority: 2 };
    },
  };
}
