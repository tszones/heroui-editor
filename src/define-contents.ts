import type { MultilineElementTransformer } from '@lexical/markdown';
import { createElement, type ReactNode } from 'react';
import { ContentsBlock } from './contents-block.tsx';
import type { ContentsEntry } from './contents-entries.ts';
import { contentsMarkup } from './contents-html.tsx';
import { type ContentsClass, contentsRule } from './contents-markdown.ts';
import { type ReadContents, readContents } from './contents-reader.tsx';
import {
  type BlockDefinition,
  type BlockOptions,
  type BlockViewProps,
  defineBlock,
} from './define-block.ts';

/** What the link to a section needs. Spread it on an `<a>`. */
export interface ContentsLink {
  href: string;
  'aria-current': 'true' | undefined;
  onClick?: (event: { preventDefault: () => void }) => void;
}

export interface ContentsViewProps<Data>
  extends Pick<BlockViewProps<Data>, 'data' | 'isEditable' | 'isSelected'> {
  /**
   * The headings of the document. They follow every change. A single
   * first-level heading at the top is the title and left out.
   */
  entries: readonly ContentsEntry[];
  /** `id` of the section at the top of the screen. */
  activeId: string | null;
  linkTo: (entry: ContentsEntry) => ContentsLink;
}

export interface ContentsOptions<Data extends object>
  extends Pick<
    BlockOptions<Data>,
    | 'type'
    | 'label'
    | 'icon'
    | 'data'
    | 'keywords'
    | 'group'
    | 'isHidden'
    | 'className'
    | 'Toolbar'
    | 'upgrade'
  > {
  /** The list as writers and readers see it. */
  View(props: ContentsViewProps<Data>): ReactNode;
  /** True for a numbered list in Markdown and exported HTML. */
  isNumbered?(data: Data): boolean;
}

/** What the editor and `DocumentReader` take from it. Tells it apart from other blocks. The view here takes other props. */
export interface ContentsParts {
  readonly contents: Pick<ContentsOptions<object>, 'View' | 'isNumbered'>;
  /** For `DocumentReader`. */
  readonly read: ReadContents;
  /** For Markdown. Only pages with a table of contents download it. */
  readonly rule: (klass: ContentsClass) => MultilineElementTransformer;
}
export type ContentsDefinition<Data extends object = object> =
  BlockDefinition<Data> & ContentsParts;

export const isContents = (
  definition: BlockDefinition
): definition is ContentsDefinition => 'contents' in definition;

/**
 * A table of contents that writes itself: a block for `extensions` that lists
 * the headings of the document and follows them.
 */
export function defineContents<Data extends object>(
  options: ContentsOptions<Data>
): ContentsDefinition<Data> {
  const { View, isNumbered, ...block } = options;
  if (typeof View !== 'function')
    throw new TypeError(
      `defineContents "${options.type}": "View" is missing. Add the component that shows the entries.`
    );
  const definition: ContentsDefinition<Data> = {
    ...defineBlock<Data>({
      ...block,
      content: 'none',
      toText: () => '',
      View: (props) => createElement(ContentsBlock, { definition, ...props }),
      toHtml: (place) => contentsMarkup(definition, place),
    }),
    contents: { View, isNumbered },
    read: (...input) => readContents(definition, ...input),
    rule: (klass) => contentsRule(definition, klass),
  };
  return definition;
}
