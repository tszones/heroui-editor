import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useCallback } from 'react';
import { documentParts } from './document-parts-store.ts';

/** Marks patterns and text over the limit while the surface is mounted. */
export function useWritingSurface(
  patterns: boolean,
  limit: number | undefined
) {
  const [editor] = useLexicalComposerContext();
  return useCallback(
    (element: HTMLDivElement | null) => {
      if (!element || (!patterns && limit === undefined)) return;
      let clear: (() => void) | undefined;
      const mark = () => {
        const state = documentParts.read();
        if ('module' in state)
          clear ??= state.module.watchWritingHighlights(
            editor,
            patterns,
            limit
          );
      };
      const stop = documentParts.subscribe(mark);
      mark();
      return () => {
        stop();
        clear?.();
      };
    },
    [editor, patterns, limit]
  );
}
