import { useCallback, useRef, useState } from 'react';
import { mountNearby } from '../../lib/mount-queue.ts';

/** Mounts near the screen. It can leave again unless somebody typed in it. */
export function useNearScreen() {
  const [isMounted, setMounted] = useState(false);
  const used = useRef(false);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    return mountNearby(element, { setMounted, isUsed: () => used.current });
  }, []);
  const keep = () => {
    used.current = true;
  };
  return { isMounted, keep, ref };
}
