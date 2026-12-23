import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { BlockGroup } from './define-block.ts';
import { type AttachInline, attachInline } from './inline-attach.tsx';
import { checkInline } from './inline-check.ts';
import { type ReadInline, readInline } from './inline-reader.tsx';
import type { LocalizedText } from './localized-text.ts';

export interface InlineViewProps<Data> {
  data: Data;
  /** Language of the editor, or `lang` of `DocumentReader`. */
  lang: string;
}

export interface InlineControlProps<Data> extends InlineViewProps<Data> {
  /** Changes some fields. Each call is one undo step. */
  update: (patch: Partial<Data>) => void;
  /** Opens the panel. */
  open: () => void;
}

export interface InlinePanelProps<Data>
  extends Omit<InlineControlProps<Data>, 'open'> {
  /** The fields of the others of this kind in the document, in order. */
  others: readonly Data[];
  /** Takes it out of the sentence. */
  remove: () => void;
  /** Closes the panel. The caret goes on behind it. */
  close: () => void;
}

export interface InlineOptions<Data extends object> {
  /** Saved in documents, so keep it once documents use it. For example `status`. */
  type: string;
  /** Name in menus and for screen readers, `{ en: 'Status', 'zh-CN': '状态' }`. */
  label: LocalizedText;
  /** Any icon from lucide-react, or a component that takes `className`. */
  icon: LucideIcon;
  /** The fields and what they start with. Their types follow from these values. */
  data: Data;
  /** Fields that are only known when it is inserted, such as today. */
  start?(lang: string): Partial<Data>;
  /**
   * What stands for it in plain text, Markdown and other programs. Saved with
   * the document, so it reads well where nobody passed `extensions`.
   */
  toText(data: Data): string;
  /**
   * The fields a text stands for, the way back from `toText`. With it Markdown
   * stays short: `:status[Done]`.
   */
  fromText?(text: string): Partial<Data> | null;
  /** What a screen reader says after the label. Defaults to `toText`. */
  toName?(data: Data, lang: string): string;
  /** What everybody sees. It stands in a line of text, so use `<span>` only. */
  View(props: InlineViewProps<Data>): ReactNode;
  /** Takes the place of `View` while editing, to change it without a panel. */
  Control?(props: InlineControlProps<Data>): ReactNode;
  /** Opens on a click, or on Enter once it is selected. */
  Panel?(props: InlinePanelProps<Data>): ReactNode;
  /** Offered after `@`, next to the people of `mentions`. */
  suggest?(
    query: string,
    lang: string
  ): readonly { label: string; data: Partial<Data> }[];
  /** More words that find it in the slash menu. */
  keywords?: readonly string[];
  /** Part of the slash menu. Defaults to `insert`. */
  group?: BlockGroup;
  /** Leave it out of the menus. Documents and `insertInline` still have it. */
  isHidden?: boolean;
  /** Turns fields from an older version into the current ones. */
  upgrade?(saved: Record<string, unknown>): Partial<Data>;
}

/** Something small in a line of text, to pass to `Editor` and `DocumentReader`. */
export type InlineDefinition<Data extends object = object> =
  InlineOptions<Data> & {
    readonly kind: 'inline';
    /** For the editor. */
    readonly attach: AttachInline;
    /** For `DocumentReader`. */
    readonly read: ReadInline;
  };

/**
 * Describes something small that stands between words: a status, a date. Pass
 * the result to `extensions` and it is in the slash menu, copy and paste, HTML
 * and Markdown, and `DocumentReader`.
 */
export function defineInline<Data extends object>(
  options: InlineOptions<Data>
): InlineDefinition<Data> {
  checkInline(options);
  const definition: InlineDefinition<Data> = {
    ...options,
    kind: 'inline',
    attach: (kit) => attachInline(definition, kit),
    read: (...input) => readInline(definition, ...input),
  };
  return definition;
}
