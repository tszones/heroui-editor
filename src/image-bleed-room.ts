import { px, SMALLEST_ROOM } from './image-bleed.ts';

/** Wide and full sizes only make sense where they would look different. */
export function imageBleedRoom(figure: HTMLElement | null): boolean {
  const root = figure?.parentElement;
  if (!root?.hasAttribute('data-lexical-editor')) return false;
  const style = getComputedStyle(root);
  return ['--editor-bleed-start', '--editor-bleed-end'].every(
    (name) => px(style.getPropertyValue(name)) >= SMALLEST_ROOM
  );
}
