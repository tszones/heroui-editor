import { flushSync } from 'react-dom';

let latest = 0;

/**
 * Applies a change to the theme and lets the old page fade out on top of it.
 * The page below is the real one, so it answers clicks right away.
 */
export function soften(change: () => void): void {
  latest += 1;
  const turn = latest;
  const root = document.documentElement;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('startViewTransition' in document)) {
    change();
    return;
  }
  root.dataset.soften = 'capture';
  const transition = document.startViewTransition(() => {
    flushSync(change);
    if (turn === latest) root.dataset.soften = 'fade';
  });
  const finish = () => {
    if (turn === latest) delete root.dataset.soften;
  };
  // A skipped transition still applied the change.
  transition.ready.catch(() => undefined);
  transition.finished.then(finish, finish);
}
