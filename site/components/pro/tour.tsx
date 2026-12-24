import { Button } from '@heroui/react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { useReducedMotion } from '../landing/stage.ts';
import type { TourWindow } from './frame-session.ts';
import { useProMessages } from './messages.ts';
import { Still, type StillName } from './still.tsx';
import { TrialFrame } from './trial-frame.tsx';

type Step = Exclude<StillName, 'page'>;

/** Reads which step the scroll position stands on, and moves there on request. */
function useTrack(count: number, onStep: (step: number) => void) {
  const track = useRef<HTMLElement | null>(null);
  const report = useRef(onStep);
  useEffect(() => {
    report.current = onStep;
  });
  const ref = useCallback(
    (element: HTMLElement | null) => {
      track.current = element;
      if (!element) return;
      let last = -1;
      const read = () => {
        const { top, height } = element.getBoundingClientRect();
        const part = -top / Math.max(1, height - window.innerHeight);
        const step = Math.min(count - 1, Math.max(0, Math.floor(part * count)));
        if (step === last) return;
        last = step;
        report.current(step);
      };
      read();
      window.addEventListener('scroll', read, { passive: true });
      window.addEventListener('resize', read);
      return () => {
        window.removeEventListener('scroll', read);
        window.removeEventListener('resize', read);
      };
    },
    [count]
  );
  const go = (step: number) => {
    const element = track.current;
    if (!element) return;
    const { top, height } = element.getBoundingClientRect();
    const room = height - window.innerHeight;
    window.scrollTo({
      top: window.scrollY + top + (room * (step + 0.3)) / count,
      behavior: 'smooth',
    });
  };
  return { ref, go };
}

const phoneQuery = '(max-width: 927px)';
const useOnPhone = () =>
  useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(phoneQuery);
      query.addEventListener('change', notify);
      return () => query.removeEventListener('change', notify);
    },
    () => window.matchMedia(phoneQuery).matches,
    () => false
  );

/** The same steps as pictures under each other, for reduced motion. */
function StillTour() {
  const { tour } = useProMessages();
  return (
    <div className="pro-wrap pro-tour-still">
      {tour.steps.map(({ id, title, body }) => (
        <section key={id}>
          <h2 className="pro-title">{title}</h2>
          <p className="pro-body">{body}</p>
          <div className="pro-stage" data-kind="still">
            <Still name={id as Step} alt={title} />
          </div>
        </section>
      ))}
    </div>
  );
}

/** One real page stays in place and shows each feature as the reader scrolls. */
export function Tour() {
  const { tour } = useProMessages();
  const phone = useOnPhone();
  const { label, frame } = tour;
  // A phone has no room to show the page becoming one.
  const steps = phone
    ? tour.steps.filter(({ id }) => id !== 'phone')
    : tour.steps;
  const [step, setStep] = useState(0);
  const page = useRef<TourWindow | null>(null);
  const reduced = useReducedMotion();
  const play = (index: number) =>
    void page.current?.playStep?.(steps[index].id).catch(() => {
      // The page moved on or changed; the caption still tells what it shows.
    });
  const { ref, go } = useTrack(steps.length, (next) => {
    setStep(next);
    play(next);
  });
  if (reduced) return <StillTour />;
  const shown = Math.min(step, steps.length - 1);
  const current = steps[shown].id as Step;
  return (
    <section
      ref={ref}
      aria-label={label}
      className="pro-tour"
      style={{ '--steps': steps.length } as React.CSSProperties}
    >
      <div className="pro-tour-view">
        <div className="pro-wrap pro-tour-head">
          <div className="pro-captions">
            {steps.map(({ id, title, body }, index) => (
              <div
                key={id}
                className="pro-caption"
                data-at={Math.sign(index - shown)}
              >
                <h2 className="pro-title">{title}</h2>
                <p className="pro-body">{body}</p>
              </div>
            ))}
          </div>
          <fieldset className="pro-tour-nav" aria-label={label}>
            {steps.map(({ id, name }, index) => (
              <Button
                key={id}
                size="sm"
                variant={index === shown ? 'secondary' : 'ghost'}
                aria-current={index === shown ? 'step' : undefined}
                onPress={() => go(index)}
              >
                {name}
              </Button>
            ))}
          </fieldset>
        </div>
        <div className="pro-wrap pro-tour-stage" data-step={current}>
          <TrialFrame
            kind="tour"
            inert
            title={frame}
            still={current}
            onReady={(view) => {
              page.current = view;
              play(shown);
            }}
          />
        </div>
      </div>
    </section>
  );
}
