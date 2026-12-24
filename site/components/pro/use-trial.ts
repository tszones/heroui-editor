import { useCallback, useEffect, useRef, useState } from 'react';
import { localizePath } from '../../i18n/config.ts';
import { useI18n } from '../../i18n/provider.tsx';
import { openFrame, whenIdle } from './frame-session.ts';

/** Below this the frame shows the phone layout at its own size. */
const wide = 880;
const designWidth = 1216;

/** Keeps a wide frame at one width, so its lines break the same everywhere. */
function fit(stage: HTMLElement) {
  const measure = () => {
    const width = stage.clientWidth;
    const scale = width >= wide ? width / designWidth : 1;
    stage.style.setProperty('--frame-scale', String(scale));
    stage.dataset.layout = width >= wide ? 'wide' : 'phone';
  };
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(stage);
  return () => observer.disconnect();
}

export type TrialKind = 'page' | 'tour';

/** Asks for the trial once the stage is near and the page has settled. */
export function useStage(kind: TrialKind) {
  const { locale } = useI18n();
  const [source, setSource] = useState<string>();
  const stage = useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;
      const stopFitting = fit(element);
      let stopWaiting = () => {};
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          observer.disconnect();
          stopWaiting = whenIdle(() => {
            const query = new URLSearchParams({ embed: kind, page: 'plan' });
            query.set('theme', 'default');
            setSource(`${localizePath(locale, '/try')}?${query}`);
          });
        },
        { rootMargin: '900px 0px' }
      );
      observer.observe(element);
      return () => {
        stopFitting();
        observer.disconnect();
        stopWaiting();
      };
    },
    [kind, locale]
  );
  return { stage, source };
}

/** Follows a frame from loading to `ready`, or `missing` without a trial. */
export function useFrame(onReady?: (page: Window) => void) {
  const [state, setState] = useState<'waiting' | 'ready' | 'missing'>(
    'waiting'
  );
  const report = useRef(onReady);
  useEffect(() => {
    report.current = onReady;
  });
  const frame = useCallback((element: HTMLIFrameElement | null) => {
    if (!element) return;
    let close = () => {};
    const open = () => {
      close();
      close = openFrame(element, (page) => {
        setState(page ? 'ready' : 'missing');
        if (page) report.current?.(page);
      });
    };
    element.addEventListener('load', open);
    return () => {
      element.removeEventListener('load', open);
      close();
    };
  }, []);
  return { frame, state };
}
