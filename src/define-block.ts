import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { checkBlockOptions } from './block-definition-check.ts';
import type { LocalizedText } from './localized-text.ts';

export interface BlockViewProps<Data> {
  data: Data;
  /** Changes some fields. One undo step; quick changes are taken together. */
  update: (patch: Partial<Data>) => void;
  /** Takes the block out of the document. */
  remove: () => void;
  /** False in a read-only editor and in `DocumentReader`. */
  isEditable: boolean;
  /** The block itself is selected, not text around it. */
  isSelected: boolean;
  /** Where the writer types. Set when `content` is `text` or `blocks`. */
  children?: ReactNode;
}

export interface BlockSettingsProps<Data> {
  data: Data;
  update: (patch: Partial<Data>) => void;
}

/** Part of the slash menu a block is listed in. */
export type BlockGroup = 'text' | 'insert' | 'layout';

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
  toHtml?(props: { data: Data; children?: ReactNode }): ReactNode;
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
  /** The block as text, for plain-text export, search and word counts. */
  toText(data: Data): string;
}

/** A block with text in it. `View` shows that text where it puts `children`. */
interface ContentBlock<Data> {
  /** `text` holds one paragraph, `blocks` holds paragraphs, lists and more. */
  content: 'text' | 'blocks';
  /** Shown while the text is empty. */
  placeholder?: LocalizedText;
  /** Text next to what the writer typed, such as a title in `data`. */
  toText?(data: Data): string;
}

export type BlockOptions<Data extends object> = BlockBase<Data> &
  (PlainBlock<Data> | ContentBlock<Data>);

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
  return { ...options, kind: 'block' };
}
