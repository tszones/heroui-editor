import { useSyncExternalStore } from 'react';

const SCROLL_THRESHOLD = 8;

const listeners = new Set<() => void>();
let scheduled = 0;
let lastSnapshot: boolean | null = null;

function readScrolled(): boolean {
  if (typeof window === 'undefined') return false;
  return window.scrollY > SCROLL_THRESHOLD;
}

function flush() {
  scheduled = 0;
  const next = readScrolled();
  if (lastSnapshot === next) return;
  lastSnapshot = next;
  for (const listener of listeners) listener();
}

function onScroll() {
  if (scheduled) return;
  scheduled = requestAnimationFrame(flush);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener);
    };
  }
  lastSnapshot = readScrolled();
  if (listeners.size === 1) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (scheduled) cancelAnimationFrame(scheduled);
      scheduled = 0;
      lastSnapshot = null;
    }
  };
}

function getSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.scrollY > SCROLL_THRESHOLD;
}

function getServerSnapshot(): boolean {
  return false;
}

/** Becomes true once the window has scrolled past the top edge. */
export function useScrolled(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
