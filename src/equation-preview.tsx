import { type ReactNode, useCallback, useState } from 'react';
import { equationClasses } from './block-classes.ts';

export interface Equation {
  latex: string;
  inline: boolean;
}

/** Drawn by the reader's own function, so both show the same formula. */
export function EquationPreview({ latex, inline }: Equation) {
  const [drawn, setDrawn] = useState<Equation & { formula: ReactNode }>();
  const load = useCallback(
    (element: HTMLSpanElement | null) => {
      if (!element || !latex) return;
      let active = true;
      const show = (formula: ReactNode) => {
        if (active) setDrawn({ latex, inline, formula });
      };
      void import('./reader-math.ts').then(
        ({ renderMath }) => show(renderMath(latex, inline)),
        () => show(null)
      );
      return () => {
        active = false;
      };
    },
    [latex, inline]
  );
  const current =
    drawn?.latex === latex && drawn.inline === inline ? drawn : undefined;
  return (
    <span
      ref={load}
      className={equationClasses.source}
      data-invalid={current?.formula === null ? 'true' : undefined}
    >
      {current?.formula ?? latex}
    </span>
  );
}
