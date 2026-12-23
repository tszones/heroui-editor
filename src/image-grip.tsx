import type { KeyboardEvent, PointerEvent, Ref, RefObject } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import type { ResizeSide } from './image-resize-math.ts';
import { usePercent } from './use-percent.ts';

export interface ImageGripProps {
  ref: Ref<HTMLDivElement>;
  side: ResizeSide;
  /** Reached with Tab. One control per image is enough. */
  tabbable: boolean;
  dragging: boolean;
  /** The drag writes the percent here, so React stays out of every move. */
  label: RefObject<HTMLSpanElement | null>;
  percent: number;
  smallest: number;
  largest: number;
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

/** The bar at the edge of an image, and the percent while it is dragged. */
export function ImageGrip({
  ref,
  side,
  tabbable,
  dragging,
  label,
  percent,
  smallest,
  largest,
  onPointerDown,
  onKeyDown,
}: ImageGripProps) {
  const { image: labels } = useEditorMessages();
  const write = usePercent();
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={tabbable ? 0 : -1}
      aria-label={labels.resize}
      aria-valuemin={smallest}
      aria-valuemax={largest}
      aria-valuenow={percent}
      aria-valuetext={write(percent)}
      data-image-handle={side}
      data-dragging={dragging || undefined}
      className={`group/handle absolute inset-y-0 z-10 flex w-6 cursor-ew-resize touch-none justify-center outline-none select-none in-data-block-dragging:invisible max-w-1/2 [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:w-11 ${side === 'start' ? 'start-0' : 'end-0'}`}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <span className="pointer-events-none sticky top-4 bottom-4 my-auto flex h-12 max-h-3/5 items-center">
        <span
          aria-hidden="true"
          className="h-full w-1.5 translate-x-(--grip-x,0) rounded-full border border-background/80 bg-foreground/75 transition-[translate,width] duration-150 group-focus-visible/handle:outline-2 group-focus-visible/handle:outline-focus group-data-dragging/handle:w-2 group-data-dragging/handle:transition-[width] motion-reduce:transition-none"
        />
        {dragging ? (
          <span
            ref={label}
            className={`absolute whitespace-nowrap rounded-md bg-overlay px-1.5 py-0.5 font-medium text-overlay-foreground text-xs tabular-nums shadow-overlay data-snapped:text-(--accent-text) ${side === 'start' ? 'start-4' : 'end-4'}`}
          >
            {write(percent)}
          </span>
        ) : null}
      </span>
    </div>
  );
}

/** What the grip says while it moves, without a React update. */
export function writePercent(
  label: RefObject<HTMLSpanElement | null>,
  text: string,
  snapped: boolean
): void {
  if (!label.current) return;
  label.current.textContent = text;
  label.current.toggleAttribute('data-snapped', snapped);
}
