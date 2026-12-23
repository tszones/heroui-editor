const CONTROLS =
  'button:not([disabled]), input:not([disabled]), [role="radio"]:not([aria-disabled="true"])';

function controls(panel: HTMLElement): HTMLElement[] {
  return [...panel.querySelectorAll<HTMLElement>(CONTROLS)].filter(
    (element) => element.offsetParent !== null
  );
}

export function focusFirstControl(panel: HTMLElement | null): boolean {
  const first = panel ? controls(panel)[0] : undefined;
  first?.focus({ preventScroll: true });
  return Boolean(first);
}

const middle = (element: HTMLElement) => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

/** Nearest control in the next row, for toolbars with more than one row. */
function inNextRow(
  items: HTMLElement[],
  from: HTMLElement,
  direction: 1 | -1
): HTMLElement | undefined {
  const origin = middle(from);
  const candidates = items
    .map((element) => ({ element, ...middle(element) }))
    .filter(({ y }) => (y - origin.y) * direction > 8);
  const row = Math.min(...candidates.map(({ y }) => Math.abs(y - origin.y)));
  return candidates
    .filter(({ y }) => Math.abs(Math.abs(y - origin.y) - row) < 8)
    .sort((a, b) => Math.abs(a.x - origin.x) - Math.abs(b.x - origin.x))[0]
    ?.element;
}

function target(
  key: string,
  items: HTMLElement[],
  from: HTMLElement,
  rtl: boolean
): HTMLElement | undefined {
  const index = items.indexOf(from);
  const step = (offset: number) =>
    items[(index + offset + items.length) % items.length];
  if (key === 'ArrowRight') return step(rtl ? -1 : 1);
  if (key === 'ArrowLeft') return step(rtl ? 1 : -1);
  if (key === 'ArrowDown') return inNextRow(items, from, 1);
  if (key === 'ArrowUp') return inNextRow(items, from, -1);
  if (key === 'Home') return items[0];
  if (key === 'End') return items[items.length - 1];
  return undefined;
}

/** Arrow keys, Home and End inside the toolbar. Text fields keep their keys. */
export function moveFocus(
  panel: HTMLElement,
  event: Pick<KeyboardEvent, 'key' | 'target'>
): boolean {
  const from = event.target;
  if (!(from instanceof HTMLElement) || from instanceof HTMLInputElement)
    return false;
  const items = controls(panel);
  if (!items.includes(from)) return false;
  const rtl = getComputedStyle(panel).direction === 'rtl';
  const next = target(event.key, items, from, rtl);
  if (!next || next === from) return false;
  next.focus({ preventScroll: true });
  return true;
}

/** For Escape: a dialog around the editor closes with the next one. */
export function consumeKey(
  event: Pick<KeyboardEvent, 'preventDefault' | 'stopPropagation'>
): void {
  event.preventDefault();
  event.stopPropagation();
}
