import type { EditorThemeClasses } from 'lexical';

declare module 'lexical' {
  interface EditorThemeClasses {
    pullQuote?: string;
    split?: string;
    splitLane?: string;
    columns?: string;
    card?: string;
    collapsible?: string;
  }
}

/**
 * Editor content classes. Everything here resolves to HeroUI theme tokens, so the
 * document surface follows the host app instead of shipping its own palette.
 */
export const editorTheme: EditorThemeClasses = {
  // Lexical places text classes inside mark, sub and sup. Neutralize the
  // browser's outer highlight color and avoid sizing scripts twice.
  root: 'relative min-h-full outline-none [&_mark]:bg-transparent [&_mark]:text-inherit [&_:is(sub,sup)]:static [&_:is(sub,sup)]:text-[1em] [&_*::highlight(heroui-topic)]:text-accent [&_*::highlight(heroui-placeholder)]:bg-accent-soft [&_*::highlight(heroui-overflow)]:bg-danger/20 [&_*::highlight(heroui-find)]:bg-warning/40 [&_*::highlight(heroui-current)]:bg-accent [&_*::highlight(heroui-current)]:text-accent-foreground',
  paragraph: 'relative m-0 mb-2 last:mb-0',
  heading: {
    h1: 'relative mb-3 mt-6 scroll-m-20 text-[1.75rem] font-semibold leading-9 tracking-tight first:mt-0 last:mb-0',
    h2: 'relative mb-2.5 mt-6 scroll-m-20 text-[1.375rem] font-semibold leading-8 tracking-tight first:mt-0 last:mb-0',
    h3: 'relative mb-2 mt-5 scroll-m-20 text-[1.125rem] font-semibold leading-7 tracking-tight first:mt-0 last:mb-0',
    h4: 'relative mb-2 mt-4 text-base font-semibold first:mt-0 last:mb-0',
    h5: 'relative mb-2 mt-3 text-sm font-semibold first:mt-0 last:mb-0',
    h6: 'relative mb-2 mt-3 text-sm font-semibold first:mt-0 last:mb-0',
  },
  quote:
    'relative my-4 border-s-2 border-separator ps-4 text-muted first:mt-0 last:mb-0',
  pullQuote:
    'relative my-5 border-s-4 border-accent ps-5 text-[1.0625rem] font-medium leading-8 first:mt-0 last:mb-0',
  split:
    'relative my-4 grid grid-cols-1 gap-1 rounded-lg border border-separator bg-surface-secondary/40 sm:grid-cols-2 sm:divide-x sm:divide-separator first:mt-0 last:mb-0',
  columns:
    'relative my-4 grid grid-cols-1 rounded-lg border border-separator sm:grid-cols-3 sm:divide-x sm:divide-separator first:mt-0 last:mb-0',
  card: 'relative my-4 divide-y divide-separator rounded-lg border border-separator bg-surface-secondary/40 first:mt-0 last:mb-0',
  collapsible:
    'relative my-4 rounded-lg border border-separator first:mt-0 last:mb-0 [&>summary]:list-item [&>summary]:marker:text-muted',
  splitLane: 'min-w-0 px-3 py-2 wrap-anywhere',
  list: {
    ul: 'm-0 mb-2 list-disc ps-5 last:mb-0',
    ol: 'm-0 mb-2 list-decimal ps-5 last:mb-0',
    listitem: 'relative',
    nested: {
      listitem: 'list-none',
    },
    listitemChecked:
      'relative list-none ps-6 text-muted line-through before:absolute before:start-0 before:top-1.5 before:size-3.5 before:rounded-[3px] before:border before:border-accent before:bg-accent after:absolute after:start-[4px] after:top-[7px] after:h-[8px] after:w-[5px] after:rotate-45 after:border-e-2 after:border-b-2 after:border-accent-foreground',
    listitemUnchecked:
      'relative list-none ps-6 before:absolute before:start-0 before:top-1.5 before:size-3.5 before:rounded-[3px] before:border before:border-border before:bg-field',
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
  code: 'relative my-4 block overflow-x-auto rounded-lg border border-separator bg-surface-secondary px-4 py-3 font-mono text-[0.8125rem] leading-6 whitespace-pre-wrap first:mt-0 last:mb-0',
  codeHighlight: {
    'attr-name': 'text-accent',
    'attr-value': 'text-success-soft-foreground',
    boolean: 'text-warning-soft-foreground',
    builtin: 'text-accent',
    'class-name': 'text-warning-soft-foreground',
    comment: 'italic text-muted',
    constant: 'text-warning-soft-foreground',
    deleted: 'text-danger-soft-foreground',
    function: 'text-accent',
    inserted: 'text-success-soft-foreground',
    keyword: 'font-medium text-danger-soft-foreground',
    number: 'text-warning-soft-foreground',
    operator: 'text-muted',
    property: 'text-accent',
    punctuation: 'text-muted',
    regex: 'text-success-soft-foreground',
    selector: 'text-accent',
    string: 'text-success-soft-foreground',
    tag: 'text-danger-soft-foreground',
    variable: 'text-accent',
  },
  tableScrollableWrapper:
    'my-3 max-w-full overflow-x-auto [scrollbar-width:thin] first:mt-0 last:mb-0',
  table: 'w-full border-collapse text-sm leading-6',
  tableCell:
    'relative min-w-20 max-w-96 border border-separator px-2 py-1.5 text-start align-top wrap-anywhere sm:min-w-24 sm:px-3',
  tableCellHeader: 'bg-surface-secondary font-semibold',
  tableCellSelected: 'bg-accent/15!',
  tableSelection: 'selection:bg-transparent',
  link: 'cursor-pointer text-accent underline underline-offset-2',
  hashtag: 'text-accent',
  hr: 'my-6 border-0 border-t border-separator',
  hrSelected: 'outline outline-2 outline-offset-2 outline-focus',
};
