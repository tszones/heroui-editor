import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { checkBlockOptions } from './block-definition-check.ts';
import { rememberOwner } from './block-owner.ts';
import type { LocalizedText } from './localized-text.ts';

/** The text of a block with a `title`, in two pieces. */
export interface BlockParts {
  title: ReactNode;
  /** Undefined when there is only a title. */
  body?: ReactNode;
}

/** Where a block is among others. Only for `items`. */
interface BlockPlace {
  /** An item: its place among the items, from 0. */
  index: number;
  /** How many items there are, for the item and for the block around it. */
  count: number;
  /** An item: the fields of the block around it. */
  parentData: Readonly<Record<string, unknown>>;
}

export interface BlockViewProps<Data> extends BlockPlace {
  data: Data;
  /** Changes some fields. One undo step; quick changes are taken together. */
  update: (patch: Partial<Data>) => void;
  /** Takes the block out of the document. */
  remove: () => void;
  /** False in a read-only editor and in `DocumentReader`. */
  isEditable: boolean;
  /** The block itself is selected, not text around it. */
  isSelected: boolean;
  /** Where the writer types. Set when the block has `content`. */
  children?: ReactNode;
  /**
   * Set for a block with a `title` where nobody writes: the title and the rest
   * apart, for example for `<details>`. Show either these or `children`.
   */
  parts?: BlockParts;
  /** Adds an item after the one with the caret, or at the end. */
  addItem: () => void;
}

export interface BlockSettingsProps<Data> {
  data: Data;
  update: (patch: Partial<Data>) => void;
}

export type BlockToolbarProps<Data> = Pick<
  BlockViewProps<Data>,
  'data' | 'update' | 'remove' | 'index' | 'count' | 'parentData' | 'addItem'
>;

/** Part of the slash menu a block is listed in. */
export type BlockGroup = 'text' | 'insert' | 'layout';

export interface BlockHtmlProps<Data>
  extends Pick<
    BlockViewProps<Data>,
    'data' | 'children' | 'parts' | 'index' | 'count' | 'parentData'
  > {}

interface BlockBase<Data extends object> {
  /** Saved in documents, so keep it once documents use it. For example `poll`. */
  type: string;
  /** Name in menus: one text, or one per language, `{ en: 'Poll', 'zh-CN': '投票' }`. */
  label: LocalizedText;
  /** Any icon from lucide-react, or a component that takes `className`. */
  icon: LucideIcon;
  /**
   * The fields of a new block. Their types follow from these values, so write
   * `[] as Option[]` or `null as string | null` where a value says too little.
   */
  data: Data;
  /** The block as writers and readers see it. */
  View(props: BlockViewProps<Data>): ReactNode;
  /** Options shown in a popover, opened from the corner of the block. */
  Settings?(props: BlockSettingsProps<Data>): ReactNode;
  /** Buttons above the block while the writer is in it, or below an item. */
  Toolbar?(props: BlockToolbarProps<Data>): ReactNode;
  /** More words that find the block in the slash menu. */
  keywords?: readonly string[];
  /** Short note at the end of the menu row. */
  hint?: string;
  /** Defaults to `insert`. */
  group?: BlockGroup;
  /** Leave the block out of the menus, for one that only code inserts. */
  isHidden?: boolean;
  /** Classes of the outer element. Defaults to the space around a block. */
  className?: string;
  /**
   * Markup for exported HTML, where nothing is interactive: no hooks and no
   * event handlers. Put `children` where the text goes. Defaults to `toText`.
   */
  toHtml?(props: BlockHtmlProps<Data>): ReactNode;
  /** Reads HTML from other places. Return null to leave the element alone. */
  fromHtml?: {
    /** For example `a` or `blockquote`. */
    tag: string;
    read(element: HTMLElement): Partial<Data> | null;
  };
  /**
   * A line that turns into the block: typed and followed by a space or Enter,
   * pasted, or in imported Markdown. Return null to leave the text alone.
   */
  fromText?: {
    /** Matches the whole line, for example `/TICKET-\d+/`. */
    pattern: RegExp;
    read(match: RegExpMatchArray): Partial<Data> | null;
  };
  /**
   * One line of Markdown that `fromText` can read. Without it the block is
   * written as `::type{"field":"value"}`, which is read back exactly. A block
   * with `content` gets its text as Markdown and may return several lines.
   */
  toMarkdown?(data: Data, text: string): string;
  /** Turns fields from an older version of the block into the current ones. */
  upgrade?(saved: Record<string, unknown>): Partial<Data>;
}

/** A block without text of its own. */
interface PlainBlock<Data> {
  content?: 'none';
  placeholder?: never;
  title?: never;
  contentClassName?: never;
  item?: never;
  /** The block as text, for plain-text export, search and word counts. */
  toText(data: Data): string;
}

/** A block with text in it. `View` shows that text where it puts `children`. */
interface ContentBlock<Data> {
  /** `text` holds one paragraph, `blocks` holds paragraphs, lists and more. */
  content: 'text' | 'blocks';
  /** Shown while the text is empty. */
  placeholder?: LocalizedText;
  /**
   * For `blocks`: the first line is a heading, and this is shown while it is
   * empty. Enter goes from there to the text below.
   */
  title?: LocalizedText;
  /** Classes of the element around the text, for example a grid for items. */
  contentClassName?(
    props: Pick<BlockViewProps<Data>, 'data' | 'parentData'>
  ): string | undefined;
  item?: never;
  /** Text next to what the writer typed, such as a title in `data`. */
  toText?(data: Data): string;
}

/** A row of blocks of one kind, such as steps. Enter adds the next one. */
interface ItemsBlock<Data> {
  content: 'items';
  /**
   * What each item is: the result of `defineBlock` with a `content` of `text`
   * or `blocks`. It comes along, so leave it out of `extensions`.
   */
  item: BlockDefinition;
  /** Classes of the element around the text, for example a grid for items. */
  contentClassName?(
    props: Pick<BlockViewProps<Data>, 'data' | 'parentData'>
  ): string | undefined;
  placeholder?: never;
  title?: never;
  /** Text next to that of the items. */
  toText?(data: Data): string;
}

export type BlockOptions<Data extends object> = BlockBase<Data> &
  (PlainBlock<Data> | ContentBlock<Data> | ItemsBlock<Data>);

/** A block to pass to `Editor` and `DocumentReader` in `extensions`. */
export type BlockDefinition<Data extends object = object> =
  BlockOptions<Data> & { readonly kind: 'block' };

/**
 * Describes a block in one place. Pass the result to `extensions` and it is in
 * the slash menu, the toolbar, the block handle, copy and paste, HTML and
 * Markdown, and `DocumentReader`.
 */
export function defineBlock<Data extends object>(
  options: BlockOptions<Data>
): BlockDefinition<Data> {
  checkBlockOptions(options);
  const definition: BlockDefinition<Data> = { ...options, kind: 'block' };
  if (definition.item) rememberOwner(definition.item, definition);
  return definition;
}
