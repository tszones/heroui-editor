/**
 * True while something inside glides to its place. Endless animations do not
 * count, and neither do those driven by scrolling: they never stop running.
 */
export function isMoving(root: HTMLElement | null): boolean {
  if (typeof root?.getAnimations !== 'function') return false;
  const clock = root.ownerDocument.timeline;
  return root
    .getAnimations({ subtree: true })
    .some(
      ({ effect, playState, timeline }) =>
        playState === 'running' &&
        timeline === clock &&
        effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY
    );
}

export const isMotionReduced = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
