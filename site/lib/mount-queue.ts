import { startTransition } from 'react';

/** Editors that wait for their turn, so a fast scroll never mounts several at once. */
const waiting = new Set<() => void>();
let scheduled = false;

const idle = (run: () => void) =>
  'requestIdleCallback' in window
    ? window.requestIdleCallback(run, { timeout: 400 })
    : globalThis.setTimeout(run, 60);

function next() {
  const [task] = waiting;
  if (!task) {
    scheduled = false;
    return;
  }
  waiting.delete(task);
  startTransition(task);
  // The editor is attached on the next frames; then the following one starts.
  requestAnimationFrame(() => requestAnimationFrame(() => idle(next)));
}

/** Runs `task` as soon as the page is idle. Call the result to cancel. */
export function queueMount(task: () => void): () => void {
  waiting.add(task);
  if (!scheduled) {
    scheduled = true;
    idle(next);
  }
  return () => {
    waiting.delete(task);
  };
}
