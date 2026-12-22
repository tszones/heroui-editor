import { useCallback, useState, useSyncExternalStore } from 'react';

import { DiagramSvg } from './diagram-svg.tsx';
import {
  type DiagramRender,
  diagramThemeSnapshot,
  renderDiagram,
  subscribeDiagramTheme,
} from './mermaid-diagram.ts';

const empty: DiagramRender = { status: 'empty' };

/**
 * Draws the source once `host` is mounted, and again for a new source or theme.
 * React runs the returned cleanup first, so an outdated drawing never lands.
 */
function useDiagram(source: string, delay: number) {
  const themeKey = useSyncExternalStore(
    subscribeDiagramTheme,
    diagramThemeSnapshot,
    () => 'light'
  );
  const [result, setResult] = useState(empty);
  const host = useCallback(
    (element: HTMLElement | null) => {
      if (!element || !themeKey || !source.trim()) return;
      let cancelled = false;
      const timer = window.setTimeout(() => {
        void renderDiagram(source, element).then((next) => {
          if (!cancelled) setResult(next);
        });
      }, delay);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    },
    [source, themeKey, delay]
  );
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
