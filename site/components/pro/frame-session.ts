import { countTyping } from '../../lib/visits.ts';
import { followTheme } from './frame-theme.ts';

/** Set by the guided copy of the trial, see `demo/tour` in its repository. */
export type TourWindow = Window & {
  playStep?: (name: string) => Promise<void>;
};

/** Built before the trial could be embedded, missing, or blocked: no frame. */
const isEmbedded = (page: Document | null): page is Document =>
  !!page?.documentElement.dataset.embed;

async function untilWritten(page: Document, signal: AbortSignal) {
  // A page that is not the trial never gets the mark, so it is not waited for long.
  for (let turn = 0; turn < 600 && !signal.aborted; turn++) {
    if (turn > 100 && !isEmbedded(page)) return false;
    if (isEmbedded(page) && page.querySelector('.page-text')) return true;
    await new Promise((done) => setTimeout(done, 50));
  }
  return false;
}

/**
 * The page scrolls past the frame until someone starts to write in it. A
 * pointer or focus elsewhere hands the wheel back.
 */
function lendWheel(frame: HTMLIFrameElement, page: Document) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const root = page.documentElement;
  const hold = (held: boolean) => {
    root.style.overflow = held ? 'hidden' : '';
    if (held) delete frame.dataset.writing;
    else frame.dataset.writing = '';
  };
  root.style.scrollbarWidth = 'none';
  hold(true);
  for (const type of ['pointerdown', 'focusin'])
    page.addEventListener(type, () => hold(false), { signal });
  document.addEventListener('pointerdown', () => hold(true), { signal });
  const observer = new IntersectionObserver(
    ([entry]) => entry?.isIntersecting || hold(true),
    { threshold: 0.2 }
  );
  observer.observe(frame);
  return () => {
    listeners.abort();
    observer.disconnect();
  };
}

/**
 * Everything between a loaded frame and a removed one. Reports null when the
 * address holds something else than the trial.
 */
export function openFrame(
  frame: HTMLIFrameElement,
  onReady: (page: Window | null) => void
): () => void {
  const closing = new AbortController();
  const page = frame.contentDocument;
  const view = frame.contentWindow;
  if (page && view)
    void untilWritten(page, closing.signal).then(async (written) => {
      if (!written) {
        if (!closing.signal.aborted) onReady(null);
        return;
      }
      countTyping(page, 'try-pro');
      const cleanups = [followTheme(page)];
      if (page.documentElement.dataset.embed === 'page')
        cleanups.push(lendWheel(frame, page));
      const stop = () => {
        for (const cleanup of cleanups) cleanup();
      };
      closing.signal.addEventListener('abort', stop);
      await page.fonts.ready;
      // Shows the title and the first lines instead of mostly cover.
      if (page.documentElement.dataset.embed === 'page')
        view.scrollTo(0, page.documentElement.clientWidth >= 1000 ? 150 : 90);
      if (closing.signal.aborted) return;
      view.requestAnimationFrame(() =>
        view.requestAnimationFrame(() => onReady(view))
      );
    });
  return () => closing.abort();
}

/** Runs once the page itself has loaded and has nothing better to do. */
export function whenIdle(run: () => void): () => void {
  let handle = 0;
  const { requestIdleCallback: idle, cancelIdleCallback: cancel } = window;
  const start = () => {
    handle = idle ? idle(run, { timeout: 2500 }) : window.setTimeout(run, 400);
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
  return () => {
    window.removeEventListener('load', start);
    if (handle) (cancel ?? window.clearTimeout)(handle);
  };
}
