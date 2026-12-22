import { Slider } from '@heroui/react';
import { type CSSProperties, useRef, useState } from 'react';
import { asRun } from './use-theme-history.ts';

/** Key presses further apart than this are separate steps to undo. */
const PAUSE = 800;

/**
 * A slider that paints while it moves and saves once it stops. Only this
 * component renders during a drag.
 */
export function LiveSlider({
  label,
  value,
  min,
  max,
  track,
  thumb,
  format,
  onPreview,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  /** CSS image painted along the track. */
  track: string;
  thumb: string;
  format: (value: number) => string;
  onPreview: (value: number) => void;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  const current = draft ?? value;
  const pointer = useRef(false);
  const run = useRef({ id: Symbol(), at: 0 });
  /** A drag is one step already; a run of arrow keys becomes one. */
  const commit = (next: number) => {
    const now = performance.now();
    const goesOn = !pointer.current && now - run.current.at < PAUSE;
    const id = goesOn ? run.current.id : Symbol();
    run.current = { id, at: pointer.current ? 0 : now };
    pointer.current = false;
    asRun(id, () => onCommit(next));
  };
  const read = (next: number | number[]) => Number(next);
  return (
    <Slider
      aria-label={label}
      className="live-slider"
      minValue={min}
      maxValue={max}
      value={current}
      onPointerDownCapture={() => {
        pointer.current = true;
      }}
      onChange={(next) => {
        setDraft(read(next));
        onPreview(read(next));
      }}
      onChangeEnd={(next) => {
        commit(read(next));
        setDraft(null);
      }}
      style={{ '--track': track, '--thumb': thumb } as CSSProperties}
    >
      <Slider.Track>
        <Slider.Thumb>
          <output>{format(current)}</output>
        </Slider.Thumb>
      </Slider.Track>
    </Slider>
  );
}
