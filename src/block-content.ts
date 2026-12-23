import type { BlockDefinition, BlockViewProps } from './define-block.ts';
import type { LocalizedText } from './localized-text.ts';

/** A block without text of its own. */
export interface PlainBlock<Data> {
  content?: 'none';
  placeholder?: never;
  title?: never;
  contentClassName?: never;
  item?: never;
  /** The block as text, for plain-text export, search and word counts. */
  toText(data: Data): string;
  start?: never;
  max?: never;
}

/** A block with text in it. `View` shows that text where it puts `children`. */
export interface ContentBlock<Data> {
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
  start?: never;
  max?: never;
  /** Text next to what the writer typed, such as a title in `data`. */
  toText?(data: Data): string;
}

/** An item that a new block starts with. */
export interface BlockItemStart {
  /** Text of its first line, for example `{ en: 'Pros', 'zh-CN': '优点' }`. */
  text?: LocalizedText;
  /** Fields that differ from the `data` of the item. */
  data?: object;
}

/** A row of blocks of one kind, such as steps. Enter adds the next one. */
export interface ItemsBlock<Data> {
  content: 'items';
  /**
   * What each item is: the result of `defineBlock` with a `content` of `text`
   * or `blocks`. It comes along, so leave it out of `extensions`.
   */
  item: BlockDefinition;
  /** The items of a new block. Leave it out for one empty item. */
  start?: readonly BlockItemStart[];
  /**
   * How many items writers can add up to, for example 2 for two sides. Enter
   * at the end of the last one then goes on below the block.
   */
  max?: number;
  /** Classes of the element around the text, for example a grid for items. */
  contentClassName?(
    props: Pick<BlockViewProps<Data>, 'data' | 'parentData'>
  ): string | undefined;
  placeholder?: never;
  title?: never;
  /** Text next to that of the items. */
  toText?(data: Data): string;
}
