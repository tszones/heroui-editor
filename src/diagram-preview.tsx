import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { DiagramSvg } from './diagram-svg.tsx';
import {
  type DiagramRender,
  diagramThemeSnapshot,
  renderDiagram,
  subscribeDiagramTheme,
} from './mermaid-diagram.ts';
import { layoutBox, useNearViewport } from './near-viewport.ts';
import { whenIdle } from './when-idle.ts';

const empty: DiagramRender = { status: 'empty' };

/** The preview slot is a `contents` box, so watch the block around it. */
function previewBox(element: HTMLSpanElement) {
  return layoutBox(element.parentElement);
}

/**
 * Draws the source once its block reaches the screen, and again for a new
 * source or theme. The first drawing waits for an idle moment, so a page with a
 * diagram below the fold never pays for Mermaid during its first screen.
 */
function useDiagram(source: string, delay: number) {
  const themeKey = useSyncExternalStore(
    subscribeDiagramTheme,
    diagramThemeSnapshot,
    () => 'light'
  );
  const [result, setResult] = useState(empty);
  const element = useRef<HTMLSpanElement | null>(null);
  const [watch, near] = useNearViewport<HTMLSpanElement>(previewBox);
  const host = useCallback(
    (next: HTMLSpanElement | null) => {
      element.current = next;
      return watch(next);
    },
    [watch]
  );
  useEffect(() => {
    const target = element.current;
    if (!near || !target || !themeKey || !source.trim()) return;
    let cancelled = false;
    let timer = 0;
    const stop = whenIdle(() => {
      timer = window.setTimeout(() => {
        void renderDiagram(source, target).then((next) => {
          if (!cancelled) setResult(next);
        });
      }, delay);
    });
    return () => {
      cancelled = true;
      stop();
      if (timer) window.clearTimeout(timer);
    };
  }, [near, source, themeKey, delay]);
  return { host, result: source.trim() ? result : empty };
}

/** A Mermaid diagram, or the reason it cannot be drawn. */
export function DiagramPreview({
  source,
  label,
  errorLabel,
  delay = 0,
}: {
  source: string;
  label: string;
  errorLabel: string;
  delay?: number;
}) {
  const { host, result } = useDiagram(source, delay);
  const shown =
    result.status === 'empty'
      ? 'hidden'
      : 'mt-3 block border-t border-separator pt-3 text-sm leading-5';
  return (
    <span
      ref={host}
      className={`whitespace-normal select-none font-sans ${shown}`}
    >
      {result.status === 'ready' ? (
        <DiagramSvg svg={result.svg} label={label} />
      ) : null}
      {result.status === 'error' ? (
        <span className="block text-muted">
          {errorLabel}: {result.message}
        </span>
      ) : null}
    </span>
  );
}
