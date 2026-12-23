/**
 * Follows one pointer from press to release. Escape, a second gesture or a lost
 * pointer give up: `onEnd` then gets false. It is called once.
 * Returns how to give up, for a handle that goes away meanwhile.
 */
export function followPointer(
  handle: HTMLElement,
  { pointerId, clientX }: Pick<PointerEvent, 'pointerId' | 'clientX'>,
  {
    onTravel,
    onEnd,
  }: { onTravel: (pixels: number) => void; onEnd: (kept: boolean) => void }
): () => void {
  const events = new AbortController();
  const options = { signal: events.signal };
  const end = (kept: boolean) => {
    if (events.signal.aborted) return;
    events.abort();
    onEnd(kept);
  };
  const cancel = () => end(false);

  handle.setPointerCapture(pointerId);
  handle.addEventListener(
    'pointermove',
    (move) => {
      if (move.pointerId === pointerId) onTravel(move.clientX - clientX);
    },
    options
  );
  handle.addEventListener(
    'pointerup',
    (up) => {
      if (up.pointerId === pointerId) end(true);
    },
    options
  );
  handle.addEventListener('pointercancel', cancel, options);
  handle.addEventListener('lostpointercapture', cancel, options);
  window.addEventListener(
    'keydown',
    (key) => {
      if (key.key !== 'Escape') return;
      key.preventDefault();
      key.stopPropagation();
      cancel();
    },
    { ...options, capture: true }
  );
  return cancel;
}
