'use client';

import { Button, Input } from '@heroui/react';
import { Plus, X } from 'lucide-react';
import {
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
  useRef,
} from 'react';
import {
  addColumn,
  addRow,
  type Cells,
  fillCells,
  readSheet,
  removeColumn,
  removeRow,
  squared,
} from './block-grid-cells.ts';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import type { LocalizedText } from './localized-text.ts';
import { useLocalizedText } from './use-localized-text.ts';

export interface BlockGridProps {
  /** What the numbers are, for screen readers. */
  label: LocalizedText;
  /** Rows of texts. The first row and the first column hold names. */
  cells: Cells;
  onChange: (cells: string[][]) => void;
  /** @default 50 */
  maxRows?: number;
  /** With the column of names. @default 4 */
  maxColumns?: number;
}

function RemoveButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label={label}
      onPress={onPress}
      className="text-muted [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:size-11"
    >
      <X aria-hidden="true" className="size-4" />
    </Button>
  );
}

function AddButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Button
      size="sm"
      variant="ghost"
      onPress={onPress}
      className="text-muted [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:min-h-11"
    >
      <Plus aria-hidden="true" className="size-4" />
      {label}
    </Button>
  );
}

/** What keys, typing and pasting do in one field. */
function useCells({
  cells,
  onChange,
  maxRows = 50,
  maxColumns = 4,
}: BlockGridProps) {
  const grid = useRef<HTMLTableElement>(null);
  const rows = squared(cells);
  const canGrow = rows.length < maxRows;
  const focus = (row: number, column: number) =>
    requestAnimationFrame(() =>
      grid.current?.rows[row]?.cells[column]?.querySelector('input')?.focus()
    );
  const grow = () => {
    onChange(addRow(rows));
    focus(rows.length, 0);
  };
  const fieldAt = (row: number, column: number) => ({
    value: rows[row][column],
    onChange: ({ target }: ChangeEvent<HTMLInputElement>) =>
      onChange(
        rows.map((line, y) =>
          y === row
            ? line.map((cell, x) => (x === column ? target.value : cell))
            : line
        )
      ),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
      event.preventDefault();
      if (row < rows.length - 1) focus(row + 1, column);
      else if (canGrow && rows[row].some(Boolean)) grow();
    },
    onPaste: (event: ClipboardEvent) => {
      // The document around the field does not get what is pasted here.
      event.stopPropagation();
      const sheet = readSheet(event.clipboardData.getData('text/plain'));
      if (!sheet) return;
      event.preventDefault();
      const limit = { rows: maxRows, columns: maxColumns };
      onChange(fillCells(rows, sheet, { row, column }, limit));
    },
  });
  const canWiden = (rows[0]?.length ?? 0) < maxColumns;
  return { grid, rows, fieldAt, grow, canGrow, canWiden };
}

/**
 * A small table of fields for data that a block draws, such as a chart. Enter
 * goes down and adds a row at the end. Rows from a spreadsheet can be pasted.
 */
export function BlockGrid(props: BlockGridProps) {
  const { label, onChange } = props;
  const { table: t } = useEditorMessages();
  const text = useLocalizedText();
  const { grid, rows, fieldAt, grow, canGrow, canWiden } = useCells(props);
  const [names = []] = rows;
  return (
    <div className="flex flex-col items-start">
      <div className="max-w-full overflow-x-auto p-1 [scrollbar-width:thin]">
        <table ref={grid} aria-label={text(label)}>
          <tbody>
            {rows.map((line, row) => (
              <tr key={row}>
                {line.map((_, column) => (
                  <td key={column} className="pe-1 pb-1">
                    <Input
                      {...fieldAt(row, column)}
                      aria-label={`${t.row} ${row + 1}, ${t.column} ${column + 1}`}
                      inputMode={row && column ? 'decimal' : undefined}
                      className={cn(
                        'h-8 w-28 [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:h-11',
                        column > 0 && 'w-24',
                        row > 0 && column > 0 && 'text-end tabular-nums'
                      )}
                    />
                  </td>
                ))}
                <td>
                  {row > 0 && rows.length > 2 ? (
                    <RemoveButton
                      label={`${t.deleteRow} ${row + 1}`}
                      onPress={() => onChange(removeRow(rows, row))}
                    />
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
          {names.length > 2 ? (
            <tfoot>
              <tr>
                {names.map((_, column) => (
                  <td key={column} className="text-center">
                    {column > 0 ? (
                      <RemoveButton
                        label={`${t.deleteColumn} ${column + 1}`}
                        onPress={() => onChange(removeColumn(rows, column))}
                      />
                    ) : null}
                  </td>
                ))}
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
      <div className="flex">
        {canGrow ? <AddButton label={t.row} onPress={grow} /> : null}
        {canWiden ? (
          <AddButton
            label={t.column}
            onPress={() => onChange(addColumn(rows))}
          />
        ) : null}
      </div>
    </div>
  );
}
