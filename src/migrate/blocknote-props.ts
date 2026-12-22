import { type BlockNoteInline, isSet } from './blocknote-inline.ts';
import { file, image, video } from './media.ts';
import { paragraph, text } from './nodes.ts';
import {
  blockLook,
  isRecord,
  type JsonNode,
  type MigrationContext,
} from './types.ts';

/** A block of `editor.document`. */
export interface BlockNoteBlock {
  id?: string;
  type: string;
  props?: Record<string, unknown>;
  content?:
    | string
    | readonly (BlockNoteInline | string)[]
    | Record<string, unknown>;
  children?: readonly BlockNoteBlock[];
}

const known: Record<string, readonly string[]> = {
  heading: ['level'],
  numberedListItem: ['start'],
  checkListItem: ['checked'],
  codeBlock: ['language', 'copyable'],
  image: ['url', 'src', 'alt', 'caption', 'name', 'showPreview'],
  video: ['url', 'src', 'caption', 'showPreview'],
  audio: ['url', 'src', 'caption', 'name', 'showPreview'],
  file: ['url', 'src', 'caption', 'name'],
};
const everywhere = ['textColor', 'backgroundColor', 'textAlignment', 'id'];

export const plainText = (content: unknown): string => {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map(plainText).join('');
  if (!isRecord(content)) return '';
  return typeof content.text === 'string'
    ? content.text
    : plainText(content.content);
};

/** Lists every setting that has no place in the new document. */
export function reportBlockNoteProps(
  block: BlockNoteBlock,
  props: Record<string, unknown>,
  at: string,
  { report }: MigrationContext
) {
  const { type } = block;
  const skip = [...everywhere, ...(known[type] ?? [])];
  const rest = Object.entries(props).filter(
    ([name, value]) => isSet(value) && value !== false && !skip.includes(name)
  );
  if (type === 'toggleListItem') rest.unshift(['type', type]);
  const { backgroundColor, textAlignment } = props;
  if (isSet(backgroundColor)) {
    const isText = type !== 'codeBlock' && plainText(block.content) !== '';
    if (isText) report.add('color changed', backgroundColor, at);
    else rest.push(['backgroundColor', backgroundColor]);
  }
  const media = isBlockNoteMedia(type);
  if (media && isSet(textAlignment) && textAlignment !== 'left')
    rest.push(['textAlignment', textAlignment]);
  if (rest.length)
    report.add(
      media ? 'media-layout removed' : 'block-format removed',
      Object.fromEntries(rest),
      at
    );
}

export const isBlockNoteMedia = (type: string) =>
  /^(?:image|video|audio|file)$/.test(type);

export function readBlockNoteMedia(
  block: BlockNoteBlock,
  props: Record<string, unknown>,
  at: string,
  context: MigrationContext
): JsonNode[] {
  const { type } = block;
  const { name, caption, showPreview } = props;
  const address = props.url ?? props.src;
  const label = [name, caption].find(isSet);
  if (!isSet(address) && !label) return [];
  const isShown = showPreview !== false && /^(?:image|video)$/.test(type);
  let found: JsonNode | null;
  if (!isShown) found = file(type, address, label, at, context);
  else if (type === 'video') found = video(address, at, context);
  else found = image(address, props.alt ?? label, at, context);
  if (found) reportBlockNoteProps(block, props, at, context);
  const out = found ? [found] : [];
  // The caption is text of its own, so it stays under the picture.
  if (typeof caption === 'string' && caption && (isShown || caption !== label))
    out.push(paragraph(text(caption), blockLook(props.textAlignment)));
  return out;
}
