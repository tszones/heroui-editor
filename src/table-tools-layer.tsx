import type { ReactNode } from 'react';

import { extentOf, type TableBoxes } from './table-boxes.ts';
import type { LineDrag } from './table-line-drag.ts';
import type { TableSpot } from './table-spot.ts';

/** Shows only what lies inside the table's own scroll box. */
function Clip({
  boxes: { clip, rows, columns },
  children,
}: {
  boxes: TableBoxes;
  children: ReactNode;
}) {
  const start = Math.max(clip.start, columns[0]) - 2;
  const end = Math.min(clip.end, columns.at(-1) ?? 0) + 2;
  const top = rows[0] - 2;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-10 overflow-hidden"
      style={{
        top,
        height: (rows.at(-1) ?? 0) - rows[0] + 4,
        insetInlineStart: start,
        width: Math.max(0, end - start),
      }}
    >
      <div className="absolute" style={{ top: -top, insetInlineStart: -start }}>
        {children}
      </div>
    </div>
  );
}

/** A frame around the selected cells. */
export function TableSelectionFrame({ spot }: { spot: TableSpot }) {
  if (!spot.area) return null;
  const { boxes, area } = spot;
  const down = extentOf(boxes.rows, area.rows);
  const across = extentOf(boxes.columns, area.columns);
  return (
    <Clip boxes={boxes}>
      <div
        data-table-selection
        className="absolute rounded-xs border-2 border-accent"
        style={{
          top: down.from - 1,
          height: down.to - down.from + 1,
          insetInlineStart: across.from - 1,
          width: across.to - across.from + 1,
        }}
      />
    </Clip>
  );
}

/** Rows or columns that are dragged, and the line they would land on. */
export function TableDragLayer({
  boxes,
  drag: { axis, range, ghost, scrolled, offset, target },
}: {
  boxes: TableBoxes;
  drag: LineDrag;
}) {
  const { rows, columns } = boxes;
  const isRow = axis === 0;
  const { from, to } = extentOf(isRow ? rows : columns, range);
  const height = (rows.at(-1) ?? 0) - rows[0];
  const width = (columns.at(-1) ?? 0) - columns[0];
  const place = (at: number, size: number) =>
    isRow
      ? { top: at, height: size, insetInlineStart: columns[0], width }
      : { top: rows[0], height, insetInlineStart: at, width: size };
  return (
    <>
      <Clip boxes={boxes}>
        <div
          className="absolute bg-background/60"
          style={place(from, to - from)}
        />
      </Clip>
      <div
        data-table-ghost
        aria-hidden
        ref={(element) => {
          element?.replaceChildren(ghost);
          if (element) element.scrollLeft = scrolled;
        }}
        className="pointer-events-none absolute z-10 overflow-hidden rounded-md bg-surface opacity-85 shadow-overlay ring-1 ring-accent"
        style={place(from + offset, to - from)}
      />
      {target === null ? null : (
        <Clip boxes={boxes}>
          <div
            data-table-drop-line
            className="absolute rounded-full bg-accent"
            style={place((isRow ? rows : columns)[target] - 1.5, 3)}
          />
        </Clip>
      )}
    </>
  );
}
