import { type ReactNode, useEffect, useState } from 'react';
import { equationClasses } from './block-classes.ts';
import { useNearViewport } from './near-viewport.ts';
import { onceOnline } from './once-online.ts';
import { whenIdle } from './when-idle.ts';

export interface Equation {
  latex: string;
  inline: boolean;
}

/** Drawn by the reader's own function, so both show the same formula. */
export function EquationPreview({ latex, inline }: Equation) {
  const [drawn, setDrawn] = useState<Equation & { formula: ReactNode }>();
  const [host, near] = useNearViewport<HTMLSpanElement>();
  useEffect(() => {
    if (!near || !latex) return;
    let active = true;
    const show = (formula: ReactNode) => {
      if (active) setDrawn({ latex, inline, formula });
    };
    const stop = whenIdle(() => {
      void onceOnline(() => import('./reader-math.ts')).then(
        ({ renderMath }) => show(renderMath(latex, inline)),
        // The formula is not wrong. Its source stays, which can be read.
        () => {}
      );
    });
    return () => {
      active = false;
      stop();
    };
  }, [near, latex, inline]);
  const current =
    drawn?.latex === latex && drawn.inline === inline ? drawn : undefined;
  return (
    <span
      ref={host}
      className={equationClasses.source}
      data-invalid={current?.formula === null ? 'true' : undefined}
    >
      {current?.formula ?? latex}
    </span>
  );
}
