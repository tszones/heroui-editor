import { flushSync } from 'react-dom';
import { preloadDesignSystemCss } from './pro-themes.ts';
import type { ThemeSelection } from './theme.ts';
import { updateTheme } from './theme-store.ts';

type Point = { x: number; y: number };

/** The newest reveal. Older ones still loading or playing give way to it. */
let latest = 0;

/** Everything but a circle. Both ends have the same commands, so they blend. */
function hole({ x, y }: Point, radius: number): string {
  const arc = `a${radius} ${radius} 0 1 0`;
  return `path(evenodd, "M-9999 -9999H19999V19999H-9999Z M${x - radius} ${y}${arc} ${2 * radius} 0${arc} ${-2 * radius} 0Z")`;
}

function openCircle(origin: Point): Animation {
  const radius = Math.hypot(
    Math.max(origin.x, window.innerWidth - origin.x),
    Math.max(origin.y, window.innerHeight - origin.y)
  );
  return document.documentElement.animate(
    { clipPath: [hole(origin, 0.01), hole(origin, radius)] },
    {
      duration: 900,
      // The old page outlives the animation by a frame and must stay open.
      fill: 'forwards',
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      pseudoElement: '::view-transition-old(root)',
    }
  );
}

/**
 * Switches the whole page to a theme, opening it as a circle from `origin`.
 * Only the old page is a snapshot, with a growing hole in it. The new page
 * underneath is the real one: a captured page would ignore every click until
 * the transition ends.
 */
export async function revealTheme(
  selection: Pick<ThemeSelection, 'preset' | 'mode'>,
  origin: Point
): Promise<void> {
  latest += 1;
  const turn = latest;
  // Fetched first, so the new page never shows half a theme.
  await preloadDesignSystemCss(selection.preset);
  if (turn !== latest) return;
  const root = document.documentElement;
  const apply = () => flushSync(() => updateTheme(selection));
  const finish = () => {
    if (turn === latest) delete root.dataset.themeReveal;
  };
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply();
    finish();
    return;
  }
  if (!('startViewTransition' in document)) {
    root.dataset.themeReveal = 'fade';
    apply();
    window.setTimeout(finish, 500);
    return;
  }
  root.dataset.themeReveal = 'capture';
  const transition = document.startViewTransition(() => {
    apply();
    if (turn === latest) root.dataset.themeReveal = 'circle';
  });
  let circle: Animation | undefined;
  try {
    await transition.ready;
    circle = openCircle(origin);
    await transition.finished;
  } catch {
    // A skipped transition still applied the theme.
  } finally {
    // Or the held circle would also apply to the next old page.
    circle?.cancel();
    finish();
  }
}
