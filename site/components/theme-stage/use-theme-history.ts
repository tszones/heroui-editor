import { useCallback, useRef, useSyncExternalStore } from 'react';
import type { CustomThemeState } from '../../lib/theme-editor.ts';
import {
  getCustomThemeSnapshot,
  subscribeCustomTheme,
} from '../../lib/theme-editor-store.ts';
import {
  getThemeSnapshot,
  importTheme,
  subscribeTheme,
} from '../../lib/theme-store.ts';

interface Step {
  preset: string;
  state: CustomThemeState;
}
interface Log {
  steps: Step[];
  at: number;
}

const LIMIT = 60;

const now = (): Step => ({
  preset: getThemeSnapshot().preset,
  state: getCustomThemeSnapshot(),
});

const same = (left: Step, right: Step) =>
  left.preset === right.preset && left.state === right.state;

/** The run of key presses being applied right now, if any. */
let running: symbol | null = null;

/** Edits made under the same run count as one step. */
export function asRun(run: symbol, edit: () => void) {
  running = run;
  edit();
  running = null;
}

/** Undo and redo over what the theme store already announces. */
export class ThemeHistory {
  private log: Log = { steps: [now()], at: 0 };
  private listeners = new Set<() => void>();
  private restoring = false;
  private pending = false;
  /** The run that made the newest step, until undo or another edit. */
  private run: symbol | null = null;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    const stop = [
      subscribeTheme(this.record),
      subscribeCustomTheme(this.record),
    ];
    return () => {
      this.listeners.delete(listener);
      for (const detach of stop) detach();
    };
  };

  getSnapshot = () => this.log;

  /** Choosing a theme notifies twice; both land in one step. */
  private record = () => {
    if (this.restoring || this.pending) return;
    this.pending = true;
    const run = running;
    queueMicrotask(() => {
      this.pending = false;
      const step = now();
      const { steps, at } = this.log;
      const current = steps[at];
      if (current && same(current, step)) return;
      const kept = run && run === this.run ? at : at + 1;
      this.run = run;
      const next = [...steps.slice(0, kept), step].slice(-LIMIT);
      this.commit({ steps: next, at: next.length - 1 });
    });
  };

  private commit(log: Log) {
    this.log = log;
    for (const listener of this.listeners) listener();
  }

  move(by: -1 | 1) {
    const { steps, at } = this.log;
    const step = steps[at + by];
    if (!step) return;
    this.run = null;
    this.restoring = true;
    importTheme(step);
    this.restoring = false;
    // The store keeps a normalized copy, so compare against that one.
    const restored = steps.with(at + by, now());
    this.commit({ steps: restored, at: at + by });
  }
}

export function useThemeHistory() {
  const holder = useRef<ThemeHistory>(null);
  holder.current ??= new ThemeHistory();
  const history = holder.current;
  const { steps, at } = useSyncExternalStore(
    history.subscribe,
    history.getSnapshot,
    history.getSnapshot
  );
  return {
    canUndo: at > 0,
    canRedo: at < steps.length - 1,
    undo: useCallback(() => history.move(-1), [history]),
    redo: useCallback(() => history.move(1), [history]),
  };
}
