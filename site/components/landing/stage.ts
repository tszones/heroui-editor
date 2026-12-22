import { useCallback, useRef, useState, useSyncExternalStore } from 'react';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia(reducedMotionQuery).matches
  );
}

function subscribeReducedMotion(notify: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    prefersReducedMotion,
    () => false
  );
}

/** Time that only passes while the stage is on screen and nobody is using it. */
export interface Clock {
  wait: (ms: number) => Promise<void>;
}
export type Script = (clock: Clock) => Promise<void>;

type Hold = 'offscreen' | 'hidden' | 'pointer' | 'focus' | 'user';
type Pending = { left: number; since: number; timer: number; done: () => void };

class Stage implements Clock {
  private holds = new Set<Hold>(['offscreen']);
  private pending: Pending | null = null;
  private stopped = false;
  private cleanup: () => void;

  constructor(element: HTMLElement, script: Script, repeat: boolean) {
    const observer = new IntersectionObserver(
      ([entry]) => this.hold('offscreen', !entry?.isIntersecting),
      { threshold: 0.35 }
    );
    observer.observe(element);
    const listeners = new AbortController();
    const on = (
      target: EventTarget,
      type: string,
      reason: Hold,
      read: () => boolean
    ) =>
      target.addEventListener(type, () => this.hold(reason, read()), {
        signal: listeners.signal,
      });
    on(document, 'visibilitychange', 'hidden', () => document.hidden);
    on(element, 'pointerenter', 'pointer', () => true);
    on(element, 'pointerleave', 'pointer', () => false);
    on(element, 'focusin', 'focus', () => true);
    on(element, 'focusout', 'focus', () => false);
    this.cleanup = () => {
      observer.disconnect();
      listeners.abort();
    };
    void this.run(script, repeat);
  }

  private async run(script: Script, repeat: boolean) {
    do await script(this);
    while (repeat && !this.stopped);
    this.stop();
  }

  hold(reason: Hold, active: boolean) {
    const wasPlaying = this.holds.size === 0;
    if (active) this.holds.add(reason);
    else this.holds.delete(reason);
    const playing = this.holds.size === 0;
    if (!this.pending || playing === wasPlaying) return;
    if (playing) this.resume(this.pending);
    else {
      window.clearTimeout(this.pending.timer);
      this.pending.left -= performance.now() - this.pending.since;
    }
  }

  private resume(pending: Pending) {
    pending.since = performance.now();
    pending.timer = window.setTimeout(() => {
      this.pending = null;
      pending.done();
    }, pending.left);
  }

  /** A stopped stage never resolves again, so its script ends where it stands. */
  wait = (ms: number) =>
    new Promise<void>((done) => {
      if (this.stopped) return;
      this.pending = { left: ms, since: 0, timer: 0, done };
      if (this.holds.size === 0) this.resume(this.pending);
    });

  stop() {
    this.stopped = true;
    if (this.pending) window.clearTimeout(this.pending.timer);
    this.pending = null;
    this.cleanup();
  }
}

export interface StageControls {
  ref: (element: HTMLElement | null) => (() => void) | undefined;
  /** False once a visitor has taken over, or when motion is reduced. */
  running: boolean;
  paused: boolean;
  toggle: () => void;
  takeOver: () => void;
}

/**
 * Plays `script` on an element. The script is captured on mount and may only
 * use state setters and refs. Repeating scripts need a visible pause control.
 */
export function useStage(script: Script, repeat = true): StageControls {
  const stage = useRef<Stage | null>(null);
  const first = useRef(script);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [taken, setTaken] = useState(false);
  const ref = useCallback(
    (element: HTMLElement | null) => {
      if (!element || reduced) return;
      const current = new Stage(element, first.current, repeat);
      stage.current = current;
      return () => current.stop();
    },
    [reduced, repeat]
  );
  return {
    ref,
    paused,
    running: !taken && !reduced,
    toggle: () => {
      stage.current?.hold('user', !paused);
      setPaused(!paused);
    },
    takeOver: () => {
      stage.current?.stop();
      setTaken(true);
    },
  };
}
