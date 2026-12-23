import { DOMRenderExtension, domOverride } from '@lexical/html';
import {
  $applyNodeReplacement,
  $createTextNode,
  type AnyLexicalExtension,
  configExtension,
  DecoratorNode,
  type DOMConversion,
  type DOMConversionMap,
  type DOMExportOutput,
  type LexicalEditor,
  type LexicalExtensionConfig,
  type NodeKey,
  type SerializedLexicalNode,
  type SerializedPartial,
} from 'lexical';
import type { JSX } from 'react';
import { captionHint, imageClasses } from './block-classes.ts';
import { readWithRules } from './html-readers.ts';
import { htmlWriters } from './html-writers.ts';
import { $adoptPlainCaption, $setCaptionContent } from './image-caption.ts';
import { imageElement } from './image-element.ts';
import { $figureOf, layOutFigure } from './image-figure.ts';
import { type ImageLayout, readImageLayout } from './image-layout.ts';
import { captionSlot } from './image-query.ts';
import { $rowOf, $splitRow } from './image-row.ts';
import {
  type EditorImage,
  imageSize,
  imageSource,
  type NewImage,
  pendingImageSource,
} from './image-source.ts';
import { $setUploadId } from './image-upload-id.ts';
import { ImageView } from './image-view.tsx';

export type SerializedImageNode = SerializedLexicalNode & EditorImage;

/** Fields of exactly this version of the node. */
const imageOf = (node: ImageNode): EditorImage => ({
  src: node.__src,
  altText: node.__altText,
  ...node.__size,
  ...node.__layout,
});

/** Address and description only, before the rules for HTML have loaded. */
const plainImage = (element: HTMLElement): DOMConversion => ({
  priority: 0,
  conversion() {
    const src = imageSource(element.getAttribute('src') ?? '');
    const altText = element.getAttribute('alt') ?? '';
    return { node: src ? $createImageNode({ src, altText }) : null };
  },
});

export class ImageNode extends DecoratorNode<JSX.Element> {
  __src: string;
  __altText: string;
  __size: { width: number; height: number } | undefined;
  __layout: ImageLayout;

  static getType() {
    return 'image';
  }
  static clone(node: ImageNode) {
    const { __src, __altText, __key, __size, __layout } = node;
    return new ImageNode(__src, __altText, __key, __size, __layout);
  }
  constructor(
    src = '',
    altText = '',
    key?: NodeKey,
    size?: { width: number; height: number },
    layout: ImageLayout = {}
  ) {
    super(key);
    const url = imageSource(src);
    if (!url) throw new TypeError('Invalid image source');
    this.__src = url;
    this.__altText = altText;
    this.__size = size;
    this.__layout = layout;
  }
  static importJSON(data: SerializedPartial<SerializedImageNode>) {
    return $createImageNode({
      // One address that may not be shown must not close the whole document.
      src: imageSource(data.src ?? '') ?? pendingImageSource,
      altText: typeof data.altText === 'string' ? data.altText : '',
      width: data.width,
      height: data.height,
      displayWidth: data.displayWidth,
      align: data.align,
      link: data.link,
      row: data.row,
      rowShare: data.rowShare,
    }).updateFromJSON(data);
  }
  updateFromJSON(data: SerializedPartial<SerializedImageNode>): this {
    const node = super.updateFromJSON(data);
    $adoptPlainCaption(node);
    return node;
  }
  exportJSON(): SerializedImageNode {
    return { ...super.exportJSON(), ...this.getImage() };
  }
  static importDOM(): DOMConversionMap {
    return readWithRules('images', ['img', 'figure', 'div', 'p', 'a'], {
      img: plainImage,
    });
  }
  exportDOM(editor: LexicalEditor): DOMExportOutput {
    const full = htmlWriters.image?.(this, editor);
    return { element: full ?? imageElement(this.getImage()) };
  }
  getImage(): EditorImage {
    return imageOf(this.getLatest());
  }
  /** Changes the given fields. `undefined` clears one; the caption stays. */
  setImage(change: Partial<EditorImage>): this {
    const next = { ...this.getImage(), ...change };
    const src = imageSource(next.src);
    if (!src) return this;
    const node = this.getWritable();
    node.__src = src;
    node.__altText = next.altText;
    node.__size = imageSize(next.width, next.height);
    node.__layout = readImageLayout(next);
    return src === pendingImageSource ? node : $setUploadId(node, '');
  }
  /** Asks to stand beside the image before it. */
  isBeside(): boolean {
    return this.getLatest().__layout.row === true;
  }
  /** The image after it takes over as the first of the row. */
  remove(preserveEmptyParent?: boolean): void {
    const row = $rowOf(this);
    if (row.length > 1) $splitRow(row, (image) => image.is(this));
    super.remove(preserveEmptyParent);
  }
  isInline() {
    return false;
  }
  /** The caption, apart from the next block like any other line of text. */
  getTextContent() {
    const text = super.getTextContent();
    return text && this.getNextSibling() ? `${text}\n\n` : text;
  }
  createDOM() {
    const figure = document.createElement('figure');
    figure.className = imageClasses.figure;
    const frame = document.createElement('div');
    frame.className = imageClasses.frame;
    frame.setAttribute('data-image-frame', '');
    const caption = document.createElement('figcaption');
    caption.className = `${imageClasses.caption} ${captionHint}`;
    figure.appendChild(frame);
    figure.appendChild(caption);
    layOutFigure(figure, $figureOf(this));
    return figure;
  }
  updateDOM(_previous: this, figure: HTMLElement) {
    layOutFigure(figure, $figureOf(this));
    return false;
  }
  decorate() {
    return <ImageView nodeKey={this.__key} image={this.getImage()} />;
  }
}

export function $createImageNode(image: NewImage) {
  const node = new ImageNode(
    image.src,
    image.altText,
    undefined,
    imageSize(image.width, image.height),
    readImageLayout(image)
  );
  if (image.caption) $setCaptionContent(node, [$createTextNode(image.caption)]);
  return $applyNodeReplacement(node);
}

// Keep the public declaration expressible without Lexical's private build types.
type Configured<E extends AnyLexicalExtension> = [
  E,
  ...Partial<LexicalExtensionConfig<E>>[],
];

/** Puts the caption text inside the figure in the same commit as the image. */
export const imageCaptionExtension: Configured<typeof DOMRenderExtension> =
  configExtension(DOMRenderExtension, {
    overrides: [
      domOverride([ImageNode], {
        $getSlotTargetElement: (_node, name, figure, $next) =>
          name === captionSlot
            ? figure.querySelector<HTMLElement>(':scope > figcaption')
            : $next(),
      }),
    ],
  });
