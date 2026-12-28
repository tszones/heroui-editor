import { useLayoutEffect, useRef } from 'react';
import { anchorId } from '../../lib/doc-anchor.ts';
import { useLibrary } from '../../ui/library.ts';
import { useDocHash } from '../docs/use-doc-hash.ts';

/** Lazy galleries can replace the HTML the browser scrolled to, or mount after search closes. */
export function useGalleryAnchor() {
  const hash = useDocHash();
  const library = useLibrary();
  const released = useRef<string | null>(null);
  useLayoutEffect(() => {
    // A presentation change may move the heading, but must not take a reader
    // back to a section they deliberately scrolled away from.
    if (released.current === hash) return;
    released.current = null;
    const id = anchorId(hash);
    const target = id ? document.getElementById(id) : null;
    const gallery = target?.closest('.styles-page');
    if (!target || !gallery) return;

    const abort = new AbortController();
    let y = window.scrollY;
    const align = () => {
      if (!target.isConnected || location.hash !== hash) return;
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      y = window.scrollY;
    };
    // A preceding mobile comment editor can grow past its placeholder.
    const resize = new ResizeObserver(() => {
      if (window.scrollY === y) align();
    });
    const frame = requestAnimationFrame(() => {
      align();
      resize.observe(gallery);
    });
    function stop() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      abort.abort();
    }
    function release(event: Event) {
      if (event instanceof KeyboardEvent && !['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) return;
      if (event.target instanceof Element && event.target.closest('.library-switch')) return;
      released.current = hash;
      stop();
    }
    for (const event of ['wheel', 'touchmove', 'pointerdown', 'keydown']) {
      window.addEventListener(event, release, { passive: true, signal: abort.signal });
    }
    return stop;
  }, [hash, library]);
}
