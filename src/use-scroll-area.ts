import { useCallback } from 'react';
import { replayPointer } from './resting-pointer.ts';

/**
 * For parts that load after the scroll area they listen to. Put the returned
 * ref on a hidden element inside that area.
 */
export function useScrollArea(
  bind: (area: HTMLDivElement) => (() => void) | undefined
) {
  return useCallback(
    (marker: HTMLElement | null) => {
      const area = marker?.closest<HTMLDivElement>('[data-editor-scroll]');
      if (!area) return;
      const unbind = bind(area);
      replayPointer(area);
      return unbind;
    },
    [bind]
  );
}
