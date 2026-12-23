import { Button, Tooltip } from '@heroui/react';
import { GripHorizontal, GripVertical, Plus } from 'lucide-react';
import type { CSSProperties, RefObject } from 'react';

import { useEditorMessages } from './editor-messages.tsx';
import { isTouchScreen } from './platform.ts';
import type { TableBoxes } from './table-boxes.ts';
import type { Axis } from './table-grid.ts';
import type { LineRange } from './table-lines.ts';
import type { TableSpot } from './table-spot.ts';

/** Sides of the area that takes a press, in px. A finger needs more. */
const GRIP = { fine: { long: 32, short: 24 }, coarse: { long: 44, short: 44 } };
const DOT = 24;
/** Px of a column that must be in view before it gets a handle. */
const LEAST_VISIBLE = 20;

/** Where a handle goes, or null while its column is scrolled out of view. */
function gripStyle(
  { rows, columns, clip }: TableBoxes,
  axis: Axis,
  { first, last }: LineRange
): CSSProperties | null {
  const { long, short } = isTouchScreen() ? GRIP.coarse : GRIP.fine;
  // The dots that insert sit on both edges, and each needs its whole size.
  const between = (size: number) => Math.min(long, Math.max(short, size - DOT));
  if (axis === 0) {
    const height = between(rows[last + 1] - rows[first]);
    return {
      top: (rows[first] + rows[last + 1] - height) / 2,
      insetInlineStart: Math.max(columns[0], clip.start) - short / 2,
      width: short,
      height,
    };
  }
  const from = Math.max(columns[first], clip.start);
  const to = Math.min(columns[last + 1], clip.end);
  if (to - from < LEAST_VISIBLE) return null;
  const width = between(to - from);
  return {
    top: rows[0] - short / 2,
    insetInlineStart: (from + to - width) / 2,
    width,
    height: short,
  };
}

interface TableGripProps {
  axis: Axis;
  range: LineRange;
  spot: TableSpot;
  isOpen: boolean;
  isSelected: boolean;
  button: RefObject<HTMLButtonElement | null>;
  onOpen: () => void;
  onPointerDown: (press: PointerEvent) => void;
}

/** The handle of a row or a column: press for its menu, drag to move it. */
export function TableGrip({
  axis,
  range,
  spot,
  isOpen,
  isSelected,
  button,
  onOpen,
  onPointerDown,
}: TableGripProps) {
  const { table } = useEditorMessages();
  const style = gripStyle(spot.boxes, axis, range);
  if (!style) return null;
  const label =
    axis === 0
      ? table.rowActions.replace('{row}', String(range.first + 1))
      : table.columnActions.replace('{column}', String(range.first + 1));
  const Icon = axis === 0 ? GripVertical : GripHorizontal;
  return (
    <div
      data-table-grip={axis === 0 ? 'row' : 'column'}
      className="pointer-events-auto absolute flex touch-none select-none [-webkit-touch-callout:none]"
      style={style}
      onPointerDownCapture={(event) => onPointerDown(event.nativeEvent)}
    >
      <Tooltip delay={600} isDisabled={isOpen}>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          ref={button}
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          className="group size-full min-w-0 cursor-grab rounded-md bg-transparent! p-0 active:cursor-grabbing"
          onPress={onOpen}
        >
          <span
            data-active={isOpen || isSelected || undefined}
            className={`flex items-center justify-center rounded-md border border-separator bg-overlay text-muted shadow-surface transition-colors group-hover:bg-default group-hover:text-foreground group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-focus data-active:border-accent data-active:bg-accent data-active:text-accent-foreground motion-reduce:transition-none ${axis === 0 ? 'h-6 w-3.5' : 'h-3.5 w-6'}`}
          >
            <Icon aria-hidden className="size-3 shrink-0" />
          </span>
        </Button>
        <Tooltip.Content>{label}</Tooltip.Content>
      </Tooltip>
    </div>
  );
}

/** A dot on an edge that turns into a button for a new row or column there. */
export function TableInsert({
  axis,
  at,
  boxes,
  label,
  onInsert,
}: {
  axis: Axis;
  at: number;
  boxes: TableBoxes;
  label: string;
  onInsert: () => void;
}) {
  const { rows, columns, clip } = boxes;
  const isRow = axis === 0;
  const edge = isRow ? rows[at] : columns[at];
  if (!isRow && (edge < clip.start - 1 || edge > clip.end + 1)) return null;
  const start = Math.max(columns[0], clip.start);
  const line = isRow
    ? { width: Math.min(columns.at(-1) ?? 0, clip.end) - start }
    : { height: (rows.at(-1) ?? 0) - rows[0] };
  return (
    <div
      data-table-insert={isRow ? 'row' : 'column'}
      className="group/insert pointer-events-auto absolute flex"
      style={{
        top: (isRow ? edge : rows[0]) - DOT / 2,
        insetInlineStart: (isRow ? start : edge) - DOT / 2,
        width: DOT,
        height: DOT,
      }}
    >
      <span
        aria-hidden
        className={`pointer-events-none absolute bg-accent opacity-0 transition-opacity duration-100 group-focus-within/insert:opacity-100 group-hover/insert:opacity-100 motion-reduce:transition-none ${isRow ? 'start-1/2 top-1/2 h-0.5 -translate-y-1/2' : 'start-1/2 top-1/2 w-0.5 -translate-x-1/2 rtl:translate-x-1/2'}`}
        style={line}
      />
      <Tooltip delay={600}>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={label}
          className="group relative size-full min-w-0 rounded-full bg-transparent! p-0"
          onPress={onInsert}
        >
          <span
            aria-hidden
            className="size-1.5 rounded-full bg-muted/60 transition-opacity group-hover/insert:opacity-0 group-focus-visible:opacity-0 motion-reduce:transition-none"
          />
          <span className="absolute grid size-4.5 scale-50 place-items-center rounded-full bg-accent text-accent-foreground opacity-0 transition duration-100 group-hover/insert:scale-100 group-hover/insert:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-1 group-focus-visible:outline-focus motion-reduce:transition-none">
            <Plus aria-hidden className="size-3" />
          </span>
        </Button>
        <Tooltip.Content>{label}</Tooltip.Content>
      </Tooltip>
    </div>
  );
}
