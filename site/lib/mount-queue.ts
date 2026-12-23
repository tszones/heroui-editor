import { startTransition } from 'react';

interface Stage {
  setMounted: (isMounted: boolean) => void;
  /** Somebody typed in it, so it has to stay. */
  isUsed: () => boolean;
}

/** More live editors than this slow a phone down; the farthest one leaves. */
const limit = 12;
const near = new Set<Element>();
const waiting = new Map<Element, Stage>();
const mounted = new Map<Element, Stage>();
let scheduled = false;
let scrollTop = 0;
let scrolledAt = 0;
let speed = 0;

const idle = (run: () => void) =>
  'requestIdleCallback' in window
    ? window.requestIdleCallback(run, { timeout: 400 })
    : globalThis.setTimeout(run, 60);

/** Pixels per millisecond. */
function trackScroll() {
  const now = performance.now();
  speed = Math.abs(window.scrollY - scrollTop) / (now - scrolledAt || 1);
  scrollTop = window.scrollY;
  scrolledAt = now;
}

function distance(element: Element): number {
  const { top, bottom } = element.getBoundingClientRect();
  return Math.max(0, top - window.innerHeight, -bottom);
}

function nearest(elements: Iterable<Element>): Element[] {
  return [...elements]
    .map((element) => ({ element, distance: distance(element) }))
    .sort((a, b) => a.distance - b.distance)
    .map(({ element }) => element);
}

function dropFarthest() {
  if (mounted.size <= limit) return;
  const farthest = nearest(mounted.keys())
    .reverse()
    .find((element) => !near.has(element) && !mounted.get(element)?.isUsed());
  if (!farthest) return;
  mounted.get(farthest)?.setMounted(false);
  mounted.delete(farthest);
}

/**
 * Starting an editor takes a phone several frames, so it waits until the page
 * rests. Only a card someone slowly drags past is not left empty.
 */
function mustWait(element: Element): boolean {
  if (performance.now() - scrolledAt > 150) return false;
  return speed > 0.5 || distance(element) > 0;
}

function next() {
  const [element] = nearest(waiting.keys());
  const stage = element && waiting.get(element);
  if (!stage) {
    scheduled = false;
    return;
  }
  if (mustWait(element)) {
    setTimeout(next, 60);
    return;
  }
  waiting.delete(element);
  mounted.set(element, stage);
  startTransition(() => stage.setMounted(true));
  // The editor is attached on the next frames; then the following one starts.
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      idle(() => {
        dropFarthest();
        idle(next);
      })
    )
  );
}

function wait(element: Element, stage: Stage) {
  if (mounted.has(element)) return;
  waiting.set(element, stage);
  if (scheduled) return;
  scheduled = true;
  idle(next);
}

/** Mounts one stage at a time, the nearest first, a screen before it is seen. */
export function mountNearby(element: Element, stage: Stage): () => void {
  if (mounted.size + waiting.size === 0)
    window.addEventListener('scroll', trackScroll, { passive: true });
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.at(-1)?.isIntersecting) {
        near.add(element);
        wait(element, stage);
      } else {
        near.delete(element);
        waiting.delete(element);
      }
    },
    { rootMargin: '100% 0px' }
  );
  observer.observe(element);
  return () => {
    observer.disconnect();
    near.delete(element);
    waiting.delete(element);
    mounted.delete(element);
  };
}
