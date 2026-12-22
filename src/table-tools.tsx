import type { LexicalEditor, NodeKey } from 'lexical';
import {
  type RefObject,
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { useEditorMessages } from './editor-messages.tsx';
import { isTouchScreen } from './platform.ts';
import type { Axis } from './table-grid.ts';
import { TableGrip, TableInsert } from './table-grips.tsx';
import { registerTableKeys } from './table-keys.ts';
import { insertLineAt } from './table-line-edit.ts';
import { tableLimits } from './table-operations.ts';
import { changeWidths, dragColumnEdge } from './table-resize.ts';
import { TableResizeHandle } from './table-resize-handle.tsx';
import type { TableSpot } from './table-spot.ts';
import { TableDragLayer, TableSelectionFrame } from './table-tools-layer.tsx';
import { TableTracker } from './table-tracker.ts';
import { useLatest } from './use-latest.ts';
import {
  hasWholeLines,
  isLineSelected,
  linesAt,
  useTableGrips,
} from './use-table-grips.ts';
import { useTableMenu } from './use-table-menu.tsx';
import { useTableMessages } from './use-table-messages.tsx';

const lastOf = (edges: readonly number[]) => edges.length - 2;

interface ToolProps {
  /** Without them only the selected cells are framed. */
  controls: boolean;
  editor: LexicalEditor;
  tracker: TableTracker;
  containerRef: RefObject<HTMLElement | null>;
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
  // A finger finds the end of a column it has selected.
  return isTouchScreen() && hasWholeLines(spot, 1) && spot.area
    ? spot.area.columns.last
    : null;
}

function Tools(props: ToolProps) {
  const { editor, tracker, controls } = props;
  const spot = useSyncExternalStore(
    tracker.subscribe,
    tracker.read,
    () => null
  );
  const grips = useTableGrips(props);
  const { drag, resize, menu } = grips;
  if (!spot) return menu.element;
  const { table, boxes, dragging } = spot;
  const isIdle = controls && spot.isInUse && dragging === null && !resize.keys;
  const edge = drag || !controls ? null : resizable(spot, resize.keys?.column);
  return (
    <div
      data-table-tools
      dir={boxes.isRtl ? 'rtl' : 'ltr'}
      className="pointer-events-none absolute inset-x-0 top-0 z-20 h-0 in-data-block-dragging:invisible"
    >
      <TableSelectionFrame spot={spot} />
      {drag ? <TableDragLayer boxes={boxes} drag={drag} /> : null}
      {edge === null ? null : (
        <TableResizeHandle
          key={resize.keys ? 'keys' : 'pointer'}
          boxes={boxes}
          column={edge}
          knob={isTouchScreen()}
          isActive={!isIdle}
          keys={resize.keys ?? undefined}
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

/** Handles, insert buttons, column widths and drags of the table in use. */
export function useTableTools(
  editor: LexicalEditor,
  containerRef: RefObject<HTMLDivElement | null>,
  controls: boolean
) {
  const [tracker] = useState(() => new TableTracker(editor));
  const { listen, element: messages } = useTableMessages(editor, tracker);
  const menu = useTableMenu(editor);
  const openMenu = useLatest((cell: NodeKey) => {
    const element = editor.getElementByKey(cell);
    if (element) menu.open({ kind: 'cells', cell }, element);
  });
  return {
    bind: useCallback(
      (container: HTMLDivElement) => {
        const cleanups = [
          tracker.start(container),
          listen(),
          registerTableKeys(editor, (cell) => openMenu.current(cell)),
        ];
        return () => {
          for (const cleanup of cleanups) cleanup();
        };
      },
      [editor, listen, openMenu, tracker]
    ),
    element: (
      <>
        <Tools
          controls={controls}
          editor={editor}
          tracker={tracker}
          containerRef={containerRef}
        />
        {menu.element}
        {messages}
      </>
    ),
  };
}
