/**
 * Toolbars resting on the on-screen keyboard. Kept here, because finding none
 * in the page means going through the whole document.
 */
const dockedBars = new Set<HTMLElement>();
/** Open toolbars of a selection or a picture. */
const floating = new Set<symbol>();

export const hasDockedBar = () => dockedBars.size > 0;

/** Top of a toolbar resting on the on-screen keyboard, if there is one. */
export function dockedTop(): number {
  const [bar] = dockedBars;
  return bar?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
}

/**
 * Tells a docked toolbar to make way. Not left to `:root:has(…)`: with such a
 * rule the browser goes through the styles of the whole page whenever
 * something small is added to it, for example while a phone scrolls.
 */
function makeWay(bar: HTMLElement) {
  bar.toggleAttribute('data-yields', floating.size > 0);
}

export function addDockedBar(bar: HTMLElement) {
  dockedBars.add(bar);
  makeWay(bar);
}

export function removeDockedBar(bar: HTMLElement) {
  dockedBars.delete(bar);
  bar.removeAttribute('data-yields');
}

/** Call when a floating toolbar opens. Returns what to call when it closes. */
export function coverDockedBars(): () => void {
  const toolbar = Symbol();
  floating.add(toolbar);
  dockedBars.forEach(makeWay);
  return () => {
    floating.delete(toolbar);
    dockedBars.forEach(makeWay);
  };
}
