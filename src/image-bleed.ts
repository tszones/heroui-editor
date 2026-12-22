/** Less room than this on a side is a margin, not a place for a picture. */
const SMALLEST_ROOM = 48;

const px = (value: string) => Number.parseFloat(value) || 0;

/**
 * Measures the space beside the text and hands it to `imageBleed`, so wide and
 * full images know how far they can go in this container.
 */
export function watchBleed(root: HTMLElement): () => void {
  const scroller = root.closest<HTMLElement>('[data-editor-scroll]');
  if (!scroller) return () => {};
  const measure = () => {
    const area = scroller.getBoundingClientRect();
    const box = root.getBoundingClientRect();
    const style = getComputedStyle(root);
    const left = box.left - area.left - scroller.clientLeft;
    const right = scroller.clientWidth - left - box.width;
    const rtl = style.direction === 'rtl';
    const start = (rtl ? right : left) + px(style.paddingInlineStart);
    const end = (rtl ? left : right) + px(style.paddingInlineEnd);
    root.style.setProperty('--editor-bleed-start', `${Math.floor(start)}px`);
    root.style.setProperty('--editor-bleed-end', `${Math.floor(end)}px`);
  };
  const observer = new ResizeObserver(measure);
  observer.observe(scroller);
  observer.observe(root);
  return () => observer.disconnect();
}

/** Wide and full sizes only make sense where they would look different. */
export function imageBleedRoom(figure: HTMLElement | null): boolean {
  const root = figure?.parentElement;
  if (!root?.hasAttribute('data-lexical-editor')) return false;
  const style = getComputedStyle(root);
  return ['--editor-bleed-start', '--editor-bleed-end'].every(
    (name) => px(style.getPropertyValue(name)) >= SMALLEST_ROOM
  );
}
