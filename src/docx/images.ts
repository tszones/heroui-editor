import { fileName } from '../file-source.ts';
import { roundPercent, smallestImageWidth } from '../image-layout.ts';
import { imageSize, imageSource } from '../image-source.ts';
import { paragraph } from '../migrate/nodes.ts';
import type { JsonNode } from '../migrate/types.ts';
import { DocxError } from './errors.ts';
import { type ImageType, imageType } from './image-type.ts';
import type { DocxPackage, Relations } from './package.ts';
import type { DocxReport } from './report.ts';

interface Picture {
  name: string;
  bytes: Uint8Array;
  type: ImageType;
  /** Image nodes that show it. They get their address at the end. */
  nodes: JsonNode[];
}

export interface PictureLook {
  alt: string;
  /** Size on the page, in px. */
  width?: number;
  height?: number;
  /** Room for it, in px. */
  room: number;
  align?: 'start' | 'center' | 'end';
  link?: string;
}

/** Letters that repeated pictures may add to the document. */
const maxCopied = 32_000_000;

/** The name comes from the file, so it can hold anything. */
const safeName = (name: string) =>
  fileName(
    name
      .replace(/\.[^.]*$/, '')
      .replace(/[\p{Cc}\p{Cf}]/gu, '')
      .replace(/[<>:"|?*\\/]/g, ' ')
  ).slice(0, 100);

/** Pages copied from the web are full of pictures of one empty pixel. */
const isSpacer = ({ width = 0, height = 0 }: ImageType) =>
  width > 0 && height > 0 && width <= 2 && height <= 2;

/** Its caption stays, as a paragraph. */
function leaveOut(node: JsonNode) {
  const caption = node.$slots?.caption as JsonNode | undefined;
  const words = caption?.children ?? [];
  for (const key of Object.keys(node)) delete node[key];
  Object.assign(node, paragraph(words));
}

/** Uploads at the same time, so a long document does not open 100 at once. */
const lanes = 3;

async function dataUrl(
  { bytes, type }: Picture,
  file: DocxPackage
): Promise<string> {
  let binary = '';
  // Whole groups of three bytes, so the parts can be joined.
  const step = 24_576;
  const parts: string[] = [];
  for (let at = 0; at < bytes.byteLength; at += step) {
    if (file.pace.due()) await file.pace.rest();
    binary = String.fromCharCode(...bytes.subarray(at, at + step));
    parts.push(btoa(binary));
  }
  return `data:${type.mime};base64,${parts.join('')}`;
}

export class Pictures {
  private readonly parts = new Map<string, Picture | null>();
  private copied = 0;

  constructor(
    private readonly file: DocxPackage,
    private readonly report: DocxReport
  ) {}

  /** Unpacks the pictures a part refers to, so its text can be read in one go. */
  async load(relations: Relations) {
    for (const { kind, target, external } of relations.values()) {
      if (kind !== 'image' || external || this.parts.has(target)) continue;
      if (this.file.pace.due()) await this.file.pace.rest();
      this.parts.set(target, await this.open(target));
    }
  }

  private async open(part: string): Promise<Picture | null> {
    try {
      const bytes = await this.file.bytes(part);
      const type = bytes && imageType(bytes);
      const name = part.slice(part.lastIndexOf('/') + 1);
      return type ? { name, bytes, type, nodes: [] } : null;
    } catch (error) {
      // One broken picture is not worth losing the text for.
      if (error instanceof DocxError && error.code === 'damaged') return null;
      throw error;
    }
  }

  /** An image without its address, or null when it cannot be shown. */
  show(
    id: string | undefined,
    relations: Relations,
    look: PictureLook,
    at: string
  ): JsonNode | null {
    const relation = id ? relations.get(id) : undefined;
    const picture =
      relation && !relation.external ? this.parts.get(relation.target) : null;
    if (!picture) {
      const file = relation?.target ?? '';
      this.report.note(
        'image removed',
        { file, ...(look.alt ? { alt: look.alt } : {}) },
        at
      );
      return null;
    }
    if (isSpacer(picture.type)) {
      this.report.note('shape removed', { name: look.alt || 'spacer' }, at);
      return null;
    }
    const node: JsonNode = {
      type: 'image',
      version: 1,
      src: '',
      altText: look.alt,
      ...(imageSize(picture.type.width, picture.type.height) ??
        imageSize(look.width, look.height)),
      ...displayWidth(picture.type, look),
      ...(look.align && look.align !== 'start' ? { align: look.align } : {}),
      ...(look.link ? { link: look.link } : {}),
    };
    picture.nodes.push(node);
    return node;
  }

  /** Gives every image its address: from the host, or the file itself. */
  async finish(
    upload: ((file: File, signal: AbortSignal) => Promise<string>) | undefined,
    signal: AbortSignal = new AbortController().signal
  ) {
    const used = [...this.parts.values()].filter(
      (picture): picture is Picture => Boolean(picture?.nodes.length)
    );
    const queue = used.values();
    const work = async () => {
      for (const picture of queue) {
        const src =
          (upload && (await this.store(picture, upload, signal))) ??
          (await dataUrl(picture, this.file));
        this.address(picture, src);
      }
    };
    await Promise.all(Array.from({ length: upload ? lanes : 1 }, work));
  }

  private address({ name, nodes }: Picture, src: string) {
    for (const [index, node] of nodes.entries()) {
      if (index && src.startsWith('data:')) this.copied += src.length;
      if (this.copied <= maxCopied) node.src = src;
      else {
        this.report.note('image-upload removed', { file: name }, 'images');
        leaveOut(node);
      }
    }
  }

  private async store(
    { name, bytes, type }: Picture,
    upload: (file: File, signal: AbortSignal) => Promise<string>,
    signal: AbortSignal
  ): Promise<string | null> {
    signal.throwIfAborted();
    const base = safeName(name) || 'image';
    const file = new File([bytes.slice()], `${base}.${type.extension}`, {
      type: type.mime,
    });
    try {
      const src = imageSource(await upload(file, signal));
      if (src) return src;
    } catch {
      signal.throwIfAborted();
    }
    this.report.note('image-upload changed', { file: name }, 'images');
    return null;
  }
}

/** Nothing when the file is shown at its own size, as the editor does itself. */
function displayWidth(
  type: ImageType,
  { width, room }: PictureLook
): { displayWidth?: number } {
  if (!width || room <= 0) return {};
  const natural = type.width ?? 0;
  if (Math.abs(natural - width) <= width * 0.02 && width <= room) return {};
  const percent = (width / room) * 100;
  return {
    displayWidth:
      percent > 98 ? 100 : roundPercent(Math.max(smallestImageWidth, percent)),
  };
}
