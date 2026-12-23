import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  ArrowDown,
  ArrowDownNarrowWide,
  ArrowDownToLine,
  ArrowDownWideNarrow,
  ArrowLeft,
  ArrowLeftToLine,
  ArrowRight,
  ArrowRightToLine,
  ArrowUp,
  ArrowUpToLine,
  Columns3,
  CopyPlus,
  Eraser,
  Keyboard,
  type LucideIcon,
  MoveHorizontal,
  PaintBucket,
  PanelLeft,
  PanelTop,
  Pin,
  TableCellsMerge,
  TableCellsSplit,
  Trash2,
} from 'lucide-react';
import { menuAction } from './block-menu-insert.ts';

import type {
  BlockAction,
  BlockActionMenu,
  BlockActionSection,
} from './block-menu-model.ts';
import {
  defaultEditorMessages,
  type EditorMessages,
} from './editor-messages.tsx';
import { mirrored as flipped } from './mirrored-icon.tsx';
import type { TableFacts } from './table-facts.ts';
import type { TableAction } from './table-operations.ts';
import { highlightColors } from './text-style.ts';

export interface TableMenuOptions {
  messages: EditorMessages;
  facts: TableFacts;
}

const icons: Record<TableAction, LucideIcon> = {
  above: ArrowUpToLine,
  below: ArrowDownToLine,
  left: ArrowLeftToLine,
  right: ArrowRightToLine,
  header: PanelTop,
  headerColumn: flipped(PanelLeft),
  freezeColumn: Pin,
  duplicateRow: CopyPlus,
  duplicateColumn: CopyPlus,
  moveRowUp: ArrowUp,
  moveRowDown: ArrowDown,
  moveColumnLeft: ArrowLeft,
  moveColumnRight: ArrowRight,
  sortAscending: ArrowDownNarrowWide,
  sortDescending: ArrowDownWideNarrow,
  merge: TableCellsMerge,
  split: TableCellsSplit,
  clear: Eraser,
  deleteRow: Trash2,
  deleteColumn: Trash2,
  deleteTable: Trash2,
};

const mirrored: Partial<Record<TableAction, TableAction>> = {
  left: 'right',
  right: 'left',
  moveColumnLeft: 'moveColumnRight',
  moveColumnRight: 'moveColumnLeft',
};

export const english = defaultEditorMessages;

const startIcon = flipped(AlignLeft);
const endIcon = flipped(AlignRight);

export function actions(
  { messages, facts }: TableMenuOptions,
  ids: readonly TableAction[]
): BlockAction[] {
  return ids
    .filter((id) => facts.can.has(id))
    .map((id) => {
      // Actions count from the first column, and names from the screen.
      const shown = (facts.isRtl && mirrored[id]) || id;
      const name = shown === 'header' ? 'headerRow' : shown;
      return menuAction(
        id,
        messages.table[name],
        icons[shown],
        [english.table[name]],
        {
          isDanger: id.startsWith('delete') || undefined,
          ...(id === 'header' ? { isActive: facts.headerRow } : {}),
          ...(id === 'headerColumn' ? { isActive: facts.headerColumn } : {}),
          ...(id === 'freezeColumn' ? { isActive: facts.isFrozen } : {}),
        }
      );
    });
}

export function menu(
  id: string,
  label: string,
  icon: LucideIcon,
  sections: BlockActionSection[]
): BlockActionMenu[] {
  const filled = sections.filter((section) => section.actions.length > 0);
  return filled.length ? [{ id, label, icon, sections: filled }] : [];
}

export function alignMenu({
  messages,
  facts,
}: TableMenuOptions): BlockActionMenu[] {
  if (facts.isPlain) return [];
  const { alignments, commands, table } = messages;
  const across = (
    [
      ['start', startIcon],
      ['center', AlignCenter],
      ['end', endIcon],
    ] as const
  ).map(([value, icon]) =>
    menuAction(
      `align:${value}`,
      alignments[value],
      icon,
      [
        commands.alignment,
        english.commands.alignment,
        english.alignments[value],
      ],
      { isActive: (facts.align || 'start') === value }
    )
  );
  const down = (['top', 'middle', 'bottom'] as const).map((value) =>
    menuAction(
      `valign:${value}`,
      table[value],
      AlignVerticalJustifyCenter,
      [
        table.verticalAlignment,
        english.table.verticalAlignment,
        english.table[value],
      ],
      { isActive: (facts.verticalAlign || 'top') === value }
    )
  );
  return menu('align', commands.alignment, startIcon, [
    { actions: across },
    { label: table.verticalAlignment, actions: down },
  ]);
}

export function fillMenu({
  messages,
  facts,
}: TableMenuOptions): BlockActionMenu[] {
  if (facts.isPlain) return [];
  const { colors, table } = messages;
  return menu('fill', table.background, PaintBucket, [
    {
      actions: highlightColors.map(({ id, name }) =>
        menuAction(
          `fill:${name}`,
          colors[name],
          PaintBucket,
          [table.background, english.table.background, english.colors[name]],
          { color: id, isActive: facts.background === id }
        )
      ),
    },
  ]);
}

export function widthMenu({
  messages,
  facts,
}: TableMenuOptions): BlockActionMenu[] {
  if (facts.isPlain || facts.isCards) return [];
  const { table } = messages;
  const { first, last } = facts.columns;
  const item = (
    id: string,
    name: 'resizeWithKeys' | 'fitText' | 'evenWidths',
    icon: LucideIcon
  ) =>
    menuAction(id, table[name], icon, [
      table.width,
      english.table.width,
      english.table[name],
    ]);
  return menu('width', table.width, MoveHorizontal, [
    {
      actions: [
        item('width:keys', 'resizeWithKeys', Keyboard),
        item('width:fit', 'fitText', MoveHorizontal),
        ...(last > first ? [item('width:even', 'evenWidths', Columns3)] : []),
      ],
    },
  ]);
}
