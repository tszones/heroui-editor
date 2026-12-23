import { imageClasses } from './block-classes.ts';
import type { StyledBlock } from './block-style-model.ts';
import { numberingClass } from './list-number-style.ts';

/**
 * Classes a block needs to work at all: scrolling, positioning, and room for
 * the controls. Everything a reader would call "the look" belongs to a style.
 */
export const blockStructure: Record<StyledBlock, string> = {
  table:
    'heroui-editor-table scroll-shadow scroll-shadow--horizontal scroll-shadow--fade [--scroll-shadow-size:24px] my-4 min-w-0 max-w-full overflow-x-auto overscroll-x-contain [scrollbar-width:thin] first:mt-0 last:mb-0 [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:mt-6!',
  code: 'heroui-code-block relative my-4 block overflow-x-auto font-mono text-sm leading-6 whitespace-pre-wrap wrap-anywhere [scrollbar-width:thin] first:mt-0 last:mb-0',
  callout: 'heroui-callout relative my-4 first:mt-0 last:mb-0',
  quote: 'relative my-4 first:mt-0 last:mb-0',
  check: 'm-0 mb-2 last:mb-0',
  number: `m-0 mb-2 last:mb-0 ${numberingClass}`,
  divider: 'heroui-divider relative my-6 border-0',
  collapsible: 'relative my-4 first:mt-0 last:mb-0',
  image: imageClasses.figure,
  embed: 'relative my-3 first:mt-0 last:mb-0',
};
