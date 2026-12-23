import {
  Columns3,
  type LucideIcon,
  MoveHorizontal,
  Rows3,
  Table2,
} from 'lucide-react';
import { menuAction } from './block-menu-insert.ts';

import type { BlockActionMenu, BlockMenuEntry } from './block-menu-model.ts';
import {
  actions,
  alignMenu,
  english,
  fillMenu,
  menu,
  type TableMenuOptions,
  widthMenu,
} from './table-menu-parts.ts';
import type { TableAction } from './table-operations.ts';

/** What a menu is about: whole rows, whole columns, or any cells. */
export type TableMenuKind = 'row' | 'column' | 'cells';

const lookMenus = (options: TableMenuOptions) => [
  ...alignMenu(options),
  ...fillMenu(options),
];

const lineActions = {
  row: [
    ['above', 'below'],
    ['duplicateRow', 'moveRowUp', 'moveRowDown'],
    [],
    ['deleteRow'],
  ],
  column: [
    ['left', 'right'],
    ['duplicateColumn', 'moveColumnLeft', 'moveColumnRight'],
    ['sortAscending', 'sortDescending'],
    ['deleteColumn'],
  ],
} as const satisfies Record<string, readonly (readonly TableAction[])[]>;

/** The menu of a handle: a whole row or a whole column. */
function lineGroups(
  kind: 'row' | 'column',
  options: TableMenuOptions
): BlockMenuEntry[][] {
  const { facts } = options;
  const [insert, move, sort, remove] = lineActions[kind];
  const isFirst =
    kind === 'row' ? facts.rows.first === 0 : facts.columns.first === 0;
  return [
    actions(options, insert),
    actions(options, move),
    actions(options, sort),
    [
      ...(kind === 'column' ? widthMenu(options) : []),
      ...lookMenus(options),
      ...actions(options, ['clear']),
    ],
    isFirst
      ? actions(
          options,
          kind === 'row' ? ['header'] : ['headerColumn', 'freezeColumn']
        )
      : [],
    actions(options, remove),
  ];
}

const lineMenu = (
  kind: 'row' | 'column',
  icon: LucideIcon,
  options: TableMenuOptions
) =>
  menu(
    kind,
    options.messages.table[kind],
    icon,
    lineActions[kind].map((ids) => ({ actions: actions(options, ids) }))
  );

function tableMenu(options: TableMenuOptions): BlockActionMenu[] {
  const { messages, facts } = options;
  const { table } = messages;
  if (facts.isPlain)
    return menu('table', table.label, Table2, [
      { actions: actions(options, ['deleteTable']) },
    ]);
  return menu('table', table.label, Table2, [
    {
      actions: [
        ...actions(options, ['header', 'headerColumn', 'freezeColumn']),
        menuAction(
          'table:full',
          table.fullWidth,
          MoveHorizontal,
          [english.table.fullWidth],
          { isActive: !facts.fit }
        ),
      ],
      isToggles: true,
    },
    {
      actions: facts.isCards
        ? []
        : [
            menuAction('table:even', table.evenWidths, Columns3, [
              english.table.evenWidths,
            ]),
          ],
    },
    { actions: actions(options, ['deleteTable']) },
  ]);
}

function cellGroups(options: TableMenuOptions): BlockMenuEntry[][] {
  return [
    actions(options, ['merge', 'split']),
    [
      ...lineMenu('row', Rows3, options),
      ...lineMenu('column', Columns3, options),
      ...widthMenu(options),
      ...tableMenu(options),
    ],
    [...lookMenus(options), ...actions(options, ['clear'])],
  ];
}

/** The menu of a row, a column or the selected cells, without a look. */
export function tableMenuEntries(
  kind: TableMenuKind,
  options: TableMenuOptions
): BlockMenuEntry[][] {
  const groups =
    kind === 'cells' ? cellGroups(options) : lineGroups(kind, options);
  return groups.filter((group) => group.length > 0);
}
