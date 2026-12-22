import type { EditorThemeClasses } from 'lexical';
import { numberingClass } from './list-number-style.ts';

declare module 'lexical' {
  interface EditorThemeClasses {
    pullQuote?: string;
    split?: string;
    splitLane?: string;
    columns?: string;
    sideBySide?: string;
    card?: string;
    collapsible?: string;
    callout?: string;
  }
}

/**
 * Editor content classes. Block chrome resolves to HeroUI tokens. The writing
 * canvas color comes from `Editor`'s `canvas` prop, not from these classes.
 */
export const editorTheme: EditorThemeClasses = {
  // Lexical places text classes inside mark, sub and sup. Neutralize the
  // browser's outer highlight color and avoid sizing scripts twice.
  root: 'relative min-h-full outline-none [&_mark]:bg-transparent [&_mark]:text-inherit [&_:is(sub,sup)]:static [&_:is(sub,sup)]:text-[1em]',
  paragraph: 'relative m-0 mb-2 last:mb-0',
  heading: {
    h1: 'relative mb-3 mt-6 scroll-m-20 text-3xl font-semibold leading-9 tracking-tight first:mt-0 last:mb-0',
    h2: 'relative mb-2.5 mt-6 scroll-m-20 text-2xl font-semibold leading-8 tracking-tight first:mt-0 last:mb-0',
    h3: 'relative mb-2 mt-5 scroll-m-20 text-lg font-semibold leading-7 tracking-tight first:mt-0 last:mb-0',
    h4: 'relative mb-2 mt-4 text-base font-semibold [font-family:var(--font-heading,var(--font-sans))] first:mt-0 last:mb-0',
    h5: 'relative mb-2 mt-3 text-sm font-semibold [font-family:var(--font-heading,var(--font-sans))] first:mt-0 last:mb-0',
    h6: 'relative mb-2 mt-3 text-sm font-semibold [font-family:var(--font-heading,var(--font-sans))] first:mt-0 last:mb-0',
  },
  quote:
    'relative my-4 border-s-2 border-separator ps-4 text-muted first:mt-0 last:mb-0',
  pullQuote:
    'relative my-5 border-s-4 border-accent ps-5 text-lg font-medium leading-8 first:mt-0 last:mb-0',
  split:
    'relative my-4 grid grid-cols-1 gap-1 rounded-lg border border-separator bg-surface-secondary/40 sm:grid-cols-2 sm:divide-x sm:divide-separator first:mt-0 last:mb-0',
  columns:
    'relative my-4 grid grid-cols-1 rounded-lg border border-separator sm:auto-cols-fr sm:grid-flow-col sm:divide-x sm:divide-separator first:mt-0 last:mb-0',
  sideBySide:
    'relative m-0 mb-2 grid grid-cols-1 gap-x-8 gap-y-2 sm:auto-cols-fr sm:grid-flow-col last:mb-0',
  card: 'relative my-4 divide-y divide-separator rounded-lg border border-separator bg-surface-secondary/40 first:mt-0 last:mb-0',
  collapsible:
    'relative my-4 rounded-lg border border-separator first:mt-0 last:mb-0 [&>summary]:list-item [&>summary]:marker:text-muted',
  callout:
    'heroui-callout relative my-4 flex items-start gap-1.5 rounded-xl bg-(--callout-soft) p-2.5 text-foreground first:mt-0 last:mb-0 [&>[data-callout-head]]:contents [&>[data-callout-head]]:text-(--callout-soft-foreground) [&>[data-callout-body]]:min-w-0 [&>[data-callout-body]]:flex-1 [&>[data-callout-body]]:px-1 [&>[data-callout-body]]:py-0.5',
  splitLane: 'min-w-0 px-3 py-2 wrap-anywhere',
  list: {
    ul: 'm-0 mb-2 list-disc ps-5 last:mb-0',
    ol: `m-0 mb-2 list-(--list-numbering) ps-5 last:mb-0 ${numberingClass}`,
    listitem: 'relative',
    nested: {
      // This item only holds the nested list, so it has no checkbox of its own.
      listitem: 'list-none ps-0! before:hidden! after:hidden!',
    },
    listitemChecked:
      'relative list-none ps-7 text-muted line-through decoration-muted/80 before:absolute before:start-0 before:top-[5px] before:size-[18px] before:rounded-md before:border before:border-accent before:bg-accent before:shadow-field before:transition-[background-color,border-color,box-shadow] before:duration-150 before:content-[""] hover:before:brightness-105 after:absolute after:start-[6px] after:top-[6px] after:h-[8px] after:w-[4px] after:rotate-45 after:rounded-xs after:border-e-2 after:border-b-2 after:border-accent-foreground after:content-[""] focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:outline-offset-2 focus-visible:before:outline-focus data-[editor-checklist-overlay=true]:before:invisible data-[editor-checklist-overlay=true]:after:invisible',
    listitemUnchecked:
      'relative list-none ps-7 before:absolute before:start-0 before:top-[5px] before:size-[18px] before:rounded-md before:border before:border-[color-mix(in_oklab,var(--foreground)_60%,var(--background))] before:bg-field before:shadow-field before:transition-[background-color,border-color,box-shadow] before:duration-150 before:content-[""] hover:before:bg-surface focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:outline-offset-2 focus-visible:before:outline-focus data-[editor-checklist-overlay=true]:before:invisible',
  },
  text: {
    bold: 'font-semibold',
    italic: 'italic',
    underline: 'underline underline-offset-2',
    strikethrough: 'line-through',
    underlineStrikethrough: 'underline underline-offset-2 line-through',
    code: 'rounded-md bg-default px-1.5 py-0.5 font-mono text-[0.85em] text-default-foreground',
    subscript: 'align-sub text-[0.8em]',
    superscript: 'align-super text-[0.8em]',
    highlight: 'rounded-sm bg-warning/30 px-0.5',
  },
  code: 'heroui-code-block relative my-4 block overflow-x-auto rounded-lg border border-separator bg-surface-secondary px-4 py-3 font-mono text-sm leading-6 text-foreground whitespace-pre-wrap wrap-anywhere [scrollbar-width:thin] first:mt-0 last:mb-0',
  codeHighlight: {
    'attr-name': 'text-(--accent-text)',
    'attr-value': 'text-success-soft-foreground',
    boolean: 'text-warning-soft-foreground',
    builtin: 'text-(--accent-text)',
    'class-name': 'text-warning-soft-foreground',
    comment: 'italic text-muted',
    constant: 'text-warning-soft-foreground',
    deleted: 'text-danger-soft-foreground',
    function: 'text-(--accent-text)',
    inserted: 'text-success-soft-foreground',
    keyword: 'font-medium text-danger-soft-foreground',
    number: 'text-warning-soft-foreground',
    operator: 'text-muted',
    property: 'text-(--accent-text)',
    punctuation: 'text-muted',
    regex: 'text-success-soft-foreground',
    selector: 'text-(--accent-text)',
    string: 'text-success-soft-foreground',
    tag: 'text-danger-soft-foreground',
    variable: 'text-(--accent-text)',
  },
  tableScrollableWrapper:
    'heroui-editor-table scroll-shadow scroll-shadow--horizontal scroll-shadow--fade [--scroll-shadow-size:24px] my-4 min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-lg border border-separator bg-surface [--table-fill:var(--surface)] [scrollbar-width:thin] [&_tr:last-child_td]:border-b-0 [&_tr:last-child_th]:border-b-0 first:mt-0 last:mb-0 pointer-coarse:mt-6!',
  table: 'w-full border-separate border-spacing-0 text-sm leading-6',
  tableCell:
    'relative min-w-32 max-w-96 border-b border-e border-separator px-3 py-3 text-start align-top [overflow-wrap:anywhere] last:border-e-0',
  tableCellHeader: 'bg-surface-secondary/75 font-semibold text-foreground',
  // The frame around them is drawn once, above the cells. This keeps their fill.
  tableCellSelected:
    'shadow-[inset_0_0_0_100vmax_color-mix(in_oklab,var(--accent)_14%,transparent)]',
  tableSelection: 'selection:bg-transparent',
  link: 'cursor-pointer text-(--accent-text) underline underline-offset-2',
  hashtag: 'text-(--accent-text)',
  hr: 'my-6 border-0 border-t border-separator',
  hrSelected: 'outline outline-2 outline-offset-2 outline-focus',
};
