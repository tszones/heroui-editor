import { useRef, useState } from 'react';
import {
  type LandingFormat,
  landingFormats,
  shippedFormats,
} from '../../lib/landing-code.ts';
import { flip, leaveThenFlip } from './flip.ts';
import type { Script } from './stage.ts';

/** One line of the array: still there, or commented out. */
export interface Entry {
  format: LandingFormat;
  on: boolean;
}
export const shipped: Entry[] = landingFormats.map(({ format }, index) => ({
  format,
  on: index < shippedFormats,
}));

export function moved(entries: Entry[], format: LandingFormat, step: number) {
  const from = entries.findIndex((entry) => entry.format === format);
  const to = Math.min(Math.max(from + step, 0), entries.length - 1);
  const next = [...entries];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** The array behind both the code and the toolbar, plus its demo script. */
export function useFormatSource() {
  const board = useRef<HTMLDivElement>(null);
  const [entries, setEntries] = useState(shipped);
  const [flash, setFlash] = useState<LandingFormat | null>(null);
  const set = (format: LandingFormat, on: boolean) => {
    const update = () => {
      setFlash(format);
      setEntries((current) =>
        current.map((entry) =>
          entry.format === format ? { ...entry, on } : entry
        )
      );
    };
    if (on) flip(board.current, update);
    else void leaveThenFlip(board.current, `[data-tool="${format}"]`, update);
  };
  const move = (format: LandingFormat, step: number) =>
    flip(board.current, () => {
      setFlash(format);
      setEntries((current) => moved(current, format, step));
    });
  const script: Script = async ({ wait }) => {
    await wait(1200);
    set('strikethrough', true);
    await wait(1500);
    move('strikethrough', -3);
    await wait(1500);
    set('underline', false);
    await wait(1500);
    set('highlight', true);
    await wait(2200);
    flip(board.current, () => {
      setFlash(null);
      setEntries(shipped);
    });
    await wait(900);
  };
  return { board, entries, flash, set, move, script };
}
