import { type BlockLook, blockLook, isRecord } from './types.ts';

export type SlateText = { text: string } & Record<string, unknown>;
export interface SlateElement {
  type?: string;
  children: readonly SlateNode[];
  [key: string]: unknown;
}
/** A node of a Slate or Plate value. */
export type SlateNode = SlateElement | SlateText;

export const isSlateText = (node: SlateNode): node is SlateText =>
  typeof node.text === 'string' &&
  (!Array.isArray(node.children) || node.children.length === 0);

export const isSlateNode = (node: unknown): node is SlateNode =>
  isRecord(node) &&
  (typeof node.text === 'string' ||
    (Array.isArray(node.children) && node.children.every(isSlateNode)));

/** The caption of Plate is a list of nodes. Others keep words or children. */
export function slateCaption(node: SlateElement): readonly SlateNode[] {
  const { caption } = node;
  if (Array.isArray(caption) && caption.every(isSlateNode))
    return caption.flatMap((part) =>
      isSlateText(part) ? [part] : part.children
    );
  if (typeof caption === 'string') return [{ text: caption }];
  return node.children;
}

export type SlateKind =
  | 'bullet'
  | 'check'
  | 'code'
  | 'custom'
  | 'divider'
  | 'embed'
  | 'file'
  | 'heading'
  | 'image'
  | 'item'
  | 'line'
  | 'link'
  | 'math'
  | 'number'
  | 'paragraph'
  | 'quote'
  | 'table'
  | 'video';

/**
 * Slate has no names of its own. These are the ones of Plate, of the examples
 * in the Slate repository and of the projects we looked at.
 */
const kinds: [SlateKind, RegExp][] = [
  ['paragraph', /^(?:p|paragraph|default|subtitle)$/],
  ['heading', /^(?:h[1-6]|title|head(?:er|ing)\w*)$/],
  ['quote', /^(?:block)?quote$/],
  ['item', /^(?:li|listitem|(?:check|todo|task|action)(?:list)?item|todoli)$/],
  ['bullet', /^(?:ul|list|(?:bullet|bulleted|unordered)list)$/],
  ['number', /^(?:ol|(?:number|numbered|ordered)list)$/],
  ['check', /^(?:check|todo|task)list$/],
  ['line', /^(?:lic|listitem(?:text|content|child))$/],
  ['code', /^(?:pre|code(?:block)?)$/],
  ['divider', /^(?:hr|divider|horizontalrule|thematicbreak|separator)$/],
  ['link', /^(?:a|link|hyperlink)$/],
  ['image', /^(?:img|image(?:block)?|picture)$/],
  ['video', /^(?:video|youtube|videoembed)$/],
  ['embed', /^(?:mediaembed|embed|iframe|tweet)$/],
  ['file', /^(?:file|audio|attachment)$/],
  ['math', /^(?:(?:inline|block)?(?:equation|math)|latex)$/],
  ['table', /^table$/],
];

/** `code_block`, `code-block` and `codeBlock` are the same name. */
const plainName = (type: unknown) =>
  String(type ?? 'paragraph')
    .replace(/[-_\s]/g, '')
    .toLowerCase();

export function slateKind(node: SlateElement): SlateKind {
  const name = plainName(node.type);
  return kinds.find(([, names]) => names.test(name))?.[0] ?? 'custom';
}

const levels = ['one', 'two', 'three', 'four', 'five', 'six'];

/** `h2`, `heading-two`, `heading2`, or `heading` with a level. */
export function headingLevel(node: SlateElement): number {
  const name = plainName(node.type);
  const attrs = isRecord(node.attrs) ? node.attrs : {};
  const word = levels.findIndex((level) => name.endsWith(level));
  const digit = Number(/\d$/.exec(name)?.[0]);
  return (
    digit || word + 1 || Number(node.level ?? node.depth ?? attrs.level) || 1
  );
}

export const isRow = (node: SlateNode): node is SlateElement =>
  !isSlateText(node) && /^(?:tr|tablerow)$/.test(plainName(node.type));
export const isHeaderCell = (node: SlateElement) =>
  /^(?:th|tableheader(?:cell)?|tableheadcell)$/.test(plainName(node.type));

const quiet = /^(?:id|key|_key|uuid|type|children|attributes|attrs|data)$/;
const isBlank = (value: unknown) =>
  value === null ||
  value === undefined ||
  value === '' ||
  value === false ||
  (typeof value === 'object' && Object.keys(value).length === 0);

/** Everything a node says about itself, except the parts in `used`. */
export function slateSettings(
  node: SlateElement,
  used: readonly string[] = []
): Record<string, unknown> {
  const nested = [node.attributes, node.attrs, node.data].filter(isRecord);
  const all = Object.assign({}, ...nested, node);
  return Object.fromEntries(
    Object.entries(all).filter(
      ([name, value]) =>
        !quiet.test(name) && !used.includes(name) && !isBlank(value)
    )
  );
}

/** A setting on the node, or where older versions of Plate keep it. */
export function setting(node: SlateElement, ...names: string[]): unknown {
  for (const name of names)
    for (const place of [node, node.attributes, node.attrs, node.data])
      if (isRecord(place) && !isBlank(place[name])) return place[name];
  return undefined;
}

const inlineTypes =
  /^(?:a|link|hyperlink|mention.*|inline.*|date|emoji|footnotereference|variable|placeholder|hashtag|label)$/;

export const isInlineNode = (node: SlateNode) =>
  isSlateText(node) || inlineTypes.test(plainName(node.type));

export const lookNames = ['align', 'textAlign', 'indent', 'dir', 'direction'];

/** Alignment, indent and direction, with the alignment of the parent. */
export function slateLook(node: SlateElement, outer?: unknown): BlockLook {
  const align = setting(node, 'align', 'textAlign') ?? outer;
  const names: Record<string, string> = { start: 'left', end: 'right' };
  return blockLook(
    names[String(align)] ?? align,
    setting(node, 'indent'),
    setting(node, 'dir', 'direction')
  );
}
