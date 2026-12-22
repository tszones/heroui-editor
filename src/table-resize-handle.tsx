import { type KeyboardEvent, useRef } from 'react';

import { useEditorMessages } from './editor-messages.tsx';
import type { TableBoxes } from './table-boxes.ts';
import { minColumnWidth } from './table-widths.ts';

/** Px of the area that takes a press, for a mouse and for a finger. */
const REACH = { fine: 10, coarse: 44 };
/** Px per arrow key, and with Shift. */
const STEP = { normal: 8, fine: 1 };

interface ResizeHandleProps {
  boxes: TableBoxes;
  column: number;
  /** A finger gets a knob it can see. */
  knob: boolean;
  isActive: boolean;
  /** Set while the arrow keys change the width. */
  keys?: {
    onStep: (delta: number) => void;
    onEnd: (keep: boolean) => void;
  };
  onPointerDown: (press: PointerEvent) => void;
  onFit: () => void;
}

/** The line at the end of a column that changes its width. */
export function TableResizeHandle({
  boxes,
  column,
  knob,
  isActive,
  keys,
  onPointerDown,
  onFit,
}: ResizeHandleProps) {
  const { table } = useEditorMessages();
  const ended = useRef(false);
  const { rows, columns, clip, isRtl } = boxes;
  const edge = columns[column + 1];
  if (edge < clip.start || edge > clip.end + 1) return null;
  const width = Math.round(edge - columns[column]);
  const reach = knob ? REACH.coarse : REACH.fine;
  const end = (keep: boolean) => {
    if (ended.current) return;
    ended.current = true;
    keys?.onEnd(keep);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!keys) return;
    const step = event.shiftKey ? STEP.fine : STEP.normal;
    const forward = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const back = isRtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === forward) keys.onStep(step);
    else if (event.key === back) keys.onStep(-step);
    else if (event.key === 'Enter') end(true);
    else if (event.key === 'Escape') end(false);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: A separator that moves is a control, and `<hr>` is not.
    <div
      ref={
        keys ? (element) => element?.focus({ preventScroll: true }) : undefined
      }
      role="separator"
      tabIndex={keys ? 0 : -1}
      aria-orientation="vertical"
      aria-label={table.resize.replace('{column}', String(column + 1))}
      aria-valuemin={minColumnWidth}
      aria-valuenow={width}
      aria-valuetext={table.pixels.replace('{width}', String(width))}
      data-table-resize
      className="group/resize pointer-events-auto absolute flex cursor-col-resize touch-none select-none justify-center outline-none"
      style={{
        top: rows[0],
        height: (rows.at(-1) ?? 0) - rows[0],
        insetInlineStart: edge - reach / 2,
        width: reach,
      }}
      onPointerDown={(event) => {
        event.preventDefault();
        onPointerDown(event.nativeEvent);
      }}
      onDoubleClick={onFit}
      onKeyDown={onKeyDown}
      onBlur={() => end(true)}
    >
      <span
        aria-hidden
        className={`h-full w-0.5 bg-accent transition-opacity duration-100 motion-reduce:transition-none ${isActive || knob ? '' : 'opacity-70 group-hover/resize:opacity-100'}`}
      />
      {knob ? (
        <span
          aria-hidden
          className="absolute top-1.5 h-8 w-2 rounded-full border-2 border-background bg-accent shadow-surface"
        />
      ) : null}
    </div>
  );
}
