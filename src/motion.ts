/** True while something inside glides to its place. Endless animations do not count. */
export function isMoving(root: HTMLElement | null): boolean {
  if (typeof root?.getAnimations !== 'function') return false;
  return root
    .getAnimations({ subtree: true })
    .some(
      ({ effect, playState }) =>
        playState === 'running' &&
        effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY
    );
}
