import type { LexicalEditor, NodeKey } from 'lexical';
import type { ComponentType, ReactNode } from 'react';

/** Blocks a writer can restyle one at a time. */
export const styledBlocks = [
  'table',
  'code',
  'callout',
  'quote',
  'check',
  'number',
  'divider',
  'collapsible',
  'image',
  'embed',
] as const;
export type StyledBlock = (typeof styledBlocks)[number];

/** Switches that work with every style of a block. */
export const blockOptions = {
  table: ['sideHeader', 'totals', 'compact'],
  code: ['wrap', 'lineNumbers', 'fold'],
  callout: [],
  quote: [],
  check: [],
  number: [],
  divider: [],
  collapsible: [],
  image: [],
  embed: [],
} as const satisfies Record<StyledBlock, readonly string[]>;
export type BlockOption = (typeof blockOptions)[StyledBlock][number];

/** One text, or one per language tag, e.g. `{ en: 'Zebra', 'zh-CN': '斑马纹' }`. */
export type LocalizedText = string | Readonly<Record<string, string>>;

export interface BlockStylePartProps {
  editor: LexicalEditor;
  blockKey: NodeKey;
}

export interface CodeHeaderProps extends BlockStylePartProps {
  language: string | null;
}

/** Drawn behind or beside a code line. It never becomes part of the source. */
export interface CodeLineMark {
  tone?: 'added' | 'removed';
  sign?: string;
}

interface BlockStyleBase<Block extends StyledBlock> {
  block: Block;
  /** Saved in the document. Do not rename it after documents use it. */
  id: string;
  label: LocalizedText;
  /** Small drawing for the style panel. It inherits the text color. */
  preview: ReactNode;
  /** Classes for the block element. They replace the built-in look. */
  className?: string;
  /** Offers an empty line for the title while nobody wrote one. */
  asksCaption?: boolean;
  /** Extra controls in the style panel while this style is on. */
  Controls?: ComponentType<BlockStylePartProps>;
}

export interface CodeBlockStyle extends BlockStyleBase<'code'> {
  /** Bar above the code. Omit it for the built-in one, `null` for none. */
  Header?: ComponentType<CodeHeaderProps> | null;
  /** Marks a line, for example as added or with a prompt. */
  lineMark?: (
    line: string,
    index: number,
    lines: string[]
  ) => CodeLineMark | null;
  /** What the copy button copies. Defaults to the source as written. */
  copyText?: (source: string) => string;
  /** The style shows several code blocks as one, for example as tabs. */
  group?: CodeGroupStyle;
}

export interface CodeGroupStyle {
  /** Classes for the element around the code blocks. */
  className?: string;
  /** Shown above the code blocks. */
  Header?: ComponentType<BlockStylePartProps>;
  /** Code blocks the style starts with. */
  size?: number;
  /** Show one code block at a time. */
  tabs?: boolean;
}

export interface CalloutBlockStyle extends BlockStyleBase<'callout'> {
  /** Set to false when the style draws no icon, so none is offered. */
  hasIcon?: false;
  /** Shown before the text. Omit it for the icon and the title. */
  Header?: ComponentType<BlockStylePartProps>;
}

export type TableBlockStyle = BlockStyleBase<'table'>;

export interface EmbedViewProps extends BlockStylePartProps {
  url: string;
  /** Name of the site, for example YouTube. */
  provider: string;
}

interface PartsBlockStyle<Block extends StyledBlock>
  extends BlockStyleBase<Block> {
  /** Drawn before the text, inside the block. */
  Header?: ComponentType<BlockStylePartProps>;
  /** Drawn after the text. Omit it to show the caption when there is one. */
  Footer?: ComponentType<BlockStylePartProps>;
}

export interface EmbedBlockStyle extends PartsBlockStyle<'embed'> {
  /** Drawn in place of the built-in preview. It shows the caption itself. */
  View?: ComponentType<EmbedViewProps>;
}

type PartsBlock = Exclude<StyledBlock, 'table' | 'code' | 'callout' | 'embed'>;

export type OtherBlockStyle = {
  [Block in PartsBlock]: PartsBlockStyle<Block>;
}[PartsBlock];

/** One look for one kind of block. Copy a style file and change it freely. */
export type BlockStyle =
  | TableBlockStyle
  | CodeBlockStyle
  | CalloutBlockStyle
  | EmbedBlockStyle
  | OtherBlockStyle;
export type BlockStyleOf<Block extends StyledBlock> = Extract<
  BlockStyle,
  { block: Block }
>;

/**
 * Styles offered per block, the default first. Blocks left out keep the
 * built-in look without a style panel; an empty list offers the switches only.
 */
export type BlockStyles = {
  [Block in StyledBlock]?: readonly BlockStyleOf<Block>[];
};

/** Picks the text for a language: exact tag, same language, then the first. */
export function localizedText(text: LocalizedText, locale: string): string {
  if (typeof text === 'string') return text;
  const exact = text[locale];
  if (exact) return exact;
  const language = locale.split('-')[0];
  const tag = Object.keys(text).find((key) => key.split('-')[0] === language);
  return (tag ? text[tag] : Object.values(text)[0]) ?? '';
}
