import { type PointerEvent, useCallback, useState } from 'react';
import type { ImageLightboxProps, LightboxPicture } from './image-lightbox.tsx';
import { followPointer } from './image-pointer.ts';
import { isMotionReduced } from './motion.ts';
import { useLatest } from './use-latest.ts';

/** Px a finger moves sideways to turn to the next picture. */
const SWIPE = 48;
const EASING = 'cubic-bezier(0.2, 0, 0, 1)';

/** A new picture comes in from the side it was called from. */
function enter(image: HTMLImageElement, from: number) {
  if (!from || isMotionReduced()) return;
  image.animate(
    [
      { opacity: 0, transform: `translateX(${from * 32}px)` },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 200, easing: EASING }
  );
}

function prefetch({ src }: LightboxPicture) {
  const image = new Image();
  image.referrerPolicy = 'no-referrer';
  image.src = src;
}

/** The picture follows the finger, and springs back when it was too short. */
export function swipe(
  event: PointerEvent<HTMLImageElement>,
  turn: (side: 1 | -1) => void
) {
  // Someone who zoomed in moves around the picture instead.
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  if ((window.visualViewport?.scale ?? 1) > 1.01) return;
  const image = event.currentTarget;
  let moved = 0;
  followPointer(image, event, {
    onTravel(pixels) {
      moved = pixels;
      image.style.transform = `translateX(${pixels}px)`;
    },
    onEnd(kept) {
      image.style.transform = '';
      if (kept && Math.abs(moved) >= SWIPE) return turn(moved < 0 ? 1 : -1);
      if (moved && !isMotionReduced())
        image.animate(
          [{ transform: `translateX(${moved}px)` }, { transform: 'none' }],
          { duration: 200, easing: EASING }
        );
    },
  });
}

/**
 * Which picture shows. `side` is where the next one comes from: 1 is the
 * right. The last picture is followed by the first.
 */
export function useTurning({
  pictures,
  start,
  dir,
  isOpen,
}: ImageLightboxProps) {
  const [{ index, side }, setPlace] = useState({ index: start, side: 0 });
  const count = pictures.length;
  const show = (next: number, from: number) => {
    const at = (next + count) % count;
    setPlace({ index: at, side: from });
  };
  const turn = (to: 1 | -1) => {
    if (count > 1) show(index + (dir === 'rtl' ? -to : to), to);
  };
  const onKey = useLatest((event: KeyboardEvent) => {
    if (!isOpen || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight') turn(1);
    else if (event.key === 'ArrowLeft') turn(-1);
    else return;
    event.preventDefault();
  });
  // A click on the picture leaves no control focused, so the page listens.
  const listen = useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;
      const events = new AbortController();
      element.ownerDocument.addEventListener(
        'keydown',
        (event) => onKey.current(event),
        { signal: events.signal }
      );
      return () => events.abort();
    },
    [onKey]
  );
  const onImage = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return;
      enter(image, side);
      for (const near of [index - 1, index + 1])
        prefetch(pictures[(near + count) % count]);
    },
    [index, side, pictures, count]
  );
  return { index, turn, listen, onImage };
}
