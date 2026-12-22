import { flushSync } from 'react-dom';
import { prefersReducedMotion } from './stage.ts';

const glide = 'cubic-bezier(0.22, 1, 0.36, 1)';

function spring(root: HTMLElement) {
  return getComputedStyle(root).getPropertyValue('--spring').trim() || glide;
}

function positions(root: HTMLElement) {
  const origin = root.getBoundingClientRect();
  const found = new Map<string, { x: number; y: number }>();
  for (const node of root.querySelectorAll<HTMLElement>('[data-flip]')) {
    const box = node.getBoundingClientRect();
    found.set(node.dataset.flip ?? '', {
      x: box.left - origin.left,
      y: box.top - origin.top,
    });
  }
  return found;
}

/** Commits `update`, then slides kept items from where they were and pops new ones in. */
export function flip(root: HTMLElement | null, update: () => void) {
  if (!root || prefersReducedMotion()) {
    flushSync(update);
    return;
  }
  const before = positions(root);
  flushSync(update);
  const after = positions(root);
  for (const node of root.querySelectorAll<HTMLElement>('[data-flip]')) {
    const key = node.dataset.flip ?? '';
    const from = before.get(key);
    const to = after.get(key);
    if (!to) continue;
    if (!from) {
      node.animate(
        [
          { opacity: 0, transform: 'scale(0.6)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 460, easing: spring(root) }
      );
      continue;
    }
    const x = from.x - to.x;
    const y = from.y - to.y;
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) continue;
    node.animate(
      [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
      { duration: 520, easing: glide }
    );
  }
}

/** Fades items out before `update` removes them and closes the gap. */
export async function leaveThenFlip(
  root: HTMLElement | null,
  selector: string,
  update: () => void
) {
  const leaving = root?.querySelectorAll<HTMLElement>(selector) ?? [];
  if (!prefersReducedMotion())
    await Promise.all(
      [...leaving].map(
        (node) =>
          node.animate(
            [
              { opacity: 1, transform: 'none' },
              { opacity: 0, transform: 'scale(0.7)' },
            ],
            {
              duration: 170,
              easing: 'cubic-bezier(0.64, 0, 0.78, 1)',
              fill: 'forwards',
            }
          ).finished
      )
    ).catch(() => undefined);
  flip(root, update);
}
