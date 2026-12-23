import type { LexicalEditor } from 'lexical';
import { type RefObject, useRef, useSyncExternalStore } from 'react';

import { useEditorMessages } from './editor-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import { isTouchScreen } from './platform.ts';
import type { Axis } from './table-grid.ts';
import { TableGrip, TableInsert } from './table-grips.tsx';
import { insertLineAt } from './table-line-edit.ts';
import { tableLimits } from './table-operations.ts';
import { changeWidths, dragColumnEdge } from './table-resize.ts';
import { TableResizeHandle } from './table-resize-handle.tsx';
import type { TableSpot } from './table-spot.ts';
import { TableDragLayer, TableSelectionFrame } from './table-tools-layer.tsx';
import type { TableTracker } from './table-tracker.ts';
import type { useKeyResize } from './use-key-resize.ts';
import {
  hasWholeLines,
  isLineSelected,
  linesAt,
  useTableGrips,
} from './use-table-grips.ts';

const lastOf = (edges: readonly number[]) => edges.length - 2;

export interface TableToolsProps {
  /** Without them only the selected cells are framed. */
  controls: boolean;
  editor: LexicalEditor;
  tracker: TableTracker;
  containerRef: RefObject<HTMLElement | null>;
  /** Set while the arrow keys change the width of a column. */
  resize: ReturnType<typeof useKeyResize>['keys'];
}

function Inserts({
  spot,
  onInsert,
}: {
  spot: TableSpot;
  onInsert: (axis: Axis, at: number) => void;
}) {
  const { table } = useEditorMessages();
  const { boxes, row, column } = spot;
  const [before, after] = boxes.isRtl
    ? [table.right, table.left]
    : [table.left, table.right];
  const spots: [Axis, number, string][] = [
    [0, row + 1, table.below],
    [1, column + 1, after],
  ];
  if (row === 0) spots.unshift([0, 0, table.above]);
  if (column === 0) spots.push([1, 0, before]);
  return spots
    .filter(
      ([axis]) =>
        lastOf(axis === 0 ? boxes.rows : boxes.columns) + 1 < tableLimits[axis]
    )
    .map(([axis, at, label]) => (
      <TableInsert
        key={`${axis}:${at}`}
        axis={axis}
        at={at}
        boxes={boxes}
        label={label}
        onInsert={() => onInsert(axis, at)}
      />
    ));
}

function Grip({
  axis,
  spot,
  grips,
}: {
  axis: Axis;
  spot: TableSpot;
  grips: ReturnType<typeof useTableGrips>;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const { menu, open, press } = grips;
  return (
    <TableGrip
      axis={axis}
      range={linesAt(spot, axis)}
      spot={spot}
      button={button}
      isOpen={menu.session?.kind === (axis === 0 ? 'row' : 'column')}
      isSelected={isLineSelected(spot, axis)}
      onOpen={() => open(spot, axis, button.current)}
      onPointerDown={(event) => press(spot, axis, event)}
    />
  );
}

/** The column whose end can be dragged right now. */
function resizable(spot: TableSpot, keyed: number | undefined) {
  if (keyed !== undefined) return keyed;
  if (spot.edge !== null) return spot.edge;
  if (spot.boxes.isCards) return null;
  // A finger finds the end of a column it has selected.
  return isTouchScreen() && hasWholeLines(spot, 1) && spot.area
    ? spot.area.columns.last
    : null;
}

/** What is drawn over the table in use. */
export function TableToolsView(props: TableToolsProps) {
  const { editor, tracker, controls, resize } = props;
  const spot = useSyncExternalStore(
    tracker.subscribe,
    tracker.read,
    () => null
  );
  const grips = useTableGrips(props);
  const { drag, menu } = grips;
  if (!spot) return menu.element;
  const { table, boxes, dragging } = spot;
  const isIdle = controls && spot.isInUse && dragging === null && !resize;
  const edge =
    drag || !(controls || resize) || !isFormatAllowed(editor, 'tableLayout')
      ? null
      : resizable(spot, resize?.column);
  return (
    <div
      ref={tracker.layer}
      data-table-tools
      dir={boxes.isRtl ? 'rtl' : 'ltr'}
      className="pointer-events-none absolute inset-x-0 top-0 z-20 h-0 in-data-block-dragging:invisible"
    >
      <TableSelectionFrame spot={spot} />
      {drag ? <TableDragLayer boxes={boxes} drag={drag} /> : null}
      {edge === null ? null : (
        <TableResizeHandle
          key={resize ? 'keys' : 'pointer'}
          boxes={boxes}
          column={edge}
          knob={isTouchScreen()}
          isActive={!isIdle}
          keys={resize ?? undefined}
          onPointerDown={(event) =>
            dragColumnEdge(editor, tracker, spot, edge, event)
          }
          onFit={() =>
            changeWidths(editor, table, 'fit', { first: edge, last: edge })
          }
        />
      )}
      {isIdle ? (
        <>
          {isTouchScreen() || menu.session ? null : (
            <Inserts
              spot={spot}
              onInsert={(axis, at) =>
                insertLineAt(editor, table, axis, {
                  at,
                  cross: axis === 0 ? spot.column : spot.row,
                })
              }
            />
          )}
          <Grip axis={1} spot={spot} grips={grips} />
          <Grip axis={0} spot={spot} grips={grips} />
        </>
      ) : null}
      {menu.element}
    </div>
  );
}
