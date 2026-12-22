import { decodeEntities } from './html-parse.ts';
import { isRecord } from './types.ts';

/** A block of the `blocks` array that `editor.save()` returned. */
export interface EditorJsBlock {
  id?: string;
  type: string;
  data: Record<string, unknown>;
  tunes?: Record<string, unknown>;
}

/** What `editor.save()` returned. */
export interface EditorJsDocument {
  time?: number;
  version?: string;
  blocks: readonly EditorJsBlock[];
}

export type EditorJsKind =
  | 'attaches'
  | 'audio'
  | 'code'
  | 'custom'
  | 'divider'
  | 'embed'
  | 'header'
  | 'image'
  | 'link'
  | 'list'
  | 'math'
  | 'paragraph'
  | 'quote'
  | 'raw'
  | 'table'
  | 'video';

const kinds: Record<string, EditorJsKind> = {
  attaches: 'attaches',
  audio: 'audio',
  checklist: 'list',
  code: 'code',
  codebox: 'code',
  codeflask: 'code',
  delimiter: 'divider',
  embed: 'embed',
  header: 'header',
  heading: 'header',
  image: 'image',
  latex: 'math',
  link: 'link',
  linktool: 'link',
  list: 'list',
  math: 'math',
  nestedlist: 'list',
  paragraph: 'paragraph',
  quote: 'quote',
  raw: 'raw',
  rawhtml: 'raw',
  simpleimage: 'image',
  table: 'table',
  video: 'video',
};

/**
 * Every project names its own tools, so a block with another name is read by
 * what is in it.
 */
export function editorJsKind({ type, data }: EditorJsBlock): EditorJsKind {
  // Text in several languages is an object, so every language is kept.
  if (isRecord(data.text)) return 'custom';
  const known = kinds[type.toLowerCase()];
  if (known) return known;
  const has = (...keys: string[]) =>
    Object.keys(data).every((key) => keys.includes(key));
  const { text, items, content, code, style } = data;
  if (typeof code === 'string') return 'code';
  if (typeof text === 'string' && has('text', 'level', 'alignment'))
    return data.level ? 'header' : 'paragraph';
  const isItem = (item: unknown) =>
    typeof item === 'string' || (isRecord(item) && 'content' in item);
  if (Array.isArray(items) && items.every(isItem) && typeof style === 'string')
    return 'list';
  if (Array.isArray(content) && content.length && content.every(Array.isArray))
    return 'table';
  return 'custom';
}

/** The address of an image or a file, which newer tools keep under `file`. */
export function addressOf(data: Record<string, unknown>): string {
  const file = isRecord(data.file) ? data.file : {};
  const found = [file.url, data.url, data.src, data.source, data.embed].find(
    (value): value is string => typeof value === 'string' && value !== ''
  );
  return decodeEntities(found ?? '');
}

export const wordsOf = (value: unknown) =>
  typeof value === 'string' ? value : '';

/** Settings that are switched on. Everything else says nothing. */
export const settings = (data: Record<string, unknown>, used: string[]) =>
  Object.entries(data).filter(([name, value]) => {
    if (used.includes(name) || value === false || value === 'false')
      return false;
    if (isRecord(value) || Array.isArray(value))
      return Object.keys(value).length > 0;
    return value !== null && value !== undefined && value !== '';
  });

/** The alignment tune has the name the project gave it. */
export function alignmentOf({ data, tunes }: EditorJsBlock): unknown {
  const tune = Object.values(tunes ?? {}).find(
    (value) => isRecord(value) && typeof value.alignment === 'string'
  );
  return isRecord(tune) ? tune.alignment : data.alignment;
}

export const isEditorJsBlock = (block: unknown): block is EditorJsBlock =>
  isRecord(block) && typeof block.type === 'string' && isRecord(block.data);
