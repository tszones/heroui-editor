import type { EditorThemeClasses } from 'lexical';
import { editorTheme as contentTheme } from './theme.ts';

/** The classes of the content, and what a selection looks like in it. */
export const editorTheme: EditorThemeClasses = {
  ...contentTheme,
  root: `outline-none ${contentTheme.root}`,
  list: {
    ...contentTheme.list,
    nested: { listitem: 'list-none ps-0! before:hidden! after:hidden!' },
    // The box takes the clicks. Readers get a drawn one and no more classes.
    listitemChecked:
      'relative list-none ps-7 text-muted line-through decoration-muted/80 before:absolute before:start-0 before:top-[5px] before:size-[18px] before:rounded-md before:border before:border-accent before:bg-accent before:shadow-field before:transition-[background-color,border-color,box-shadow] before:duration-150 before:content-[""] hover:before:brightness-105 after:absolute after:start-[6px] after:top-[6px] after:h-[8px] after:w-[4px] after:rotate-45 after:rounded-xs after:border-e-2 after:border-b-2 after:border-accent-foreground after:content-[""] focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:outline-offset-2 focus-visible:before:outline-focus has-focus-visible:before:outline-2 has-focus-visible:before:outline-offset-2 has-focus-visible:before:outline-focus data-[editor-checklist-overlay=true]:before:invisible data-[editor-checklist-overlay=true]:after:invisible',
    listitemUnchecked:
      'relative list-none ps-7 before:absolute before:start-0 before:top-[5px] before:size-[18px] before:rounded-md before:border before:border-[color-mix(in_oklab,var(--foreground)_60%,var(--background))] before:bg-field before:shadow-field before:transition-[background-color,border-color,box-shadow] before:duration-150 before:content-[""] hover:before:bg-surface focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:outline-offset-2 focus-visible:before:outline-focus has-focus-visible:before:outline-2 has-focus-visible:before:outline-offset-2 has-focus-visible:before:outline-focus data-[editor-checklist-overlay=true]:before:invisible',
  },
  text: {
    ...contentTheme.text,
    underlineStrikethrough: 'underline underline-offset-2 line-through',
  },
  // For a hashtag plugin that a page adds itself.
  hashtag: 'text-(--accent-text)',
  // The frame around them is drawn once, above the cells. This keeps their fill.
  tableCellSelected:
    'shadow-[inset_0_0_0_100vmax_color-mix(in_oklab,var(--accent)_14%,transparent)] forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]',
  tableSelection: 'selection:bg-transparent',
  hrSelected: 'outline outline-2 outline-offset-2 outline-focus',
};
