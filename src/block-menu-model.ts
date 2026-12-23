import {
  ArrowDown,
  ArrowUp,
  Baseline,
  ClipboardCopy,
  CopyPlus,
  Highlighter,
  Link2Off,
  ListOrdered,
  type LucideIcon,
  Palette,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { BlockFacts } from './block-facts.ts';
import { blockShortcutText } from './block-keys.ts';
import { insertBelow, menuAction } from './block-menu-insert.ts';
import { menuBlockSpecs, textBlockSpecs } from './block-registry.ts';
import { blockShortcutLabel } from './block-shortcut-label.ts';
import type { DefinedSpec } from './defined-specs.ts';
import {
  defaultEditorMessages,
  type EditorMessages,
} from './editor-messages.tsx';
import type { FormatId } from './format-access.ts';
import { highlightColors, textColors } from './text-style.ts';

/** One thing to do with the chosen blocks. */
export interface BlockAction {
  /** `duplicate`, `turn:h1`, `text:accent`, `highlight:none`, `insert:table`. */
  id: string;
  label: string;
  /** Spoken name, where the label alone says too little. */
  name?: string;
  icon: LucideIcon;
  shortcut?: string;
  /** Color shown with the label. Empty for the theme default. */
  color?: string;
  isActive?: boolean;
  isDanger?: boolean;
  /** Label, group and English names, for the search field. */
  terms: string;
}

export interface BlockActionSection {
  label?: string;
  /** Every entry is on or off by itself. Otherwise one of them is chosen. */
  isToggles?: boolean;
  actions: BlockAction[];
}

/** A row that opens more actions. */
export interface BlockActionMenu {
  id: string;
  label: string;
  icon: LucideIcon;
  sections: BlockActionSection[];
}

export type BlockMenuEntry = BlockAction | BlockActionMenu;

export const isActionMenu = (entry: BlockMenuEntry): entry is BlockActionMenu =>
  'sections' in entry;

export interface BlockMenuOptions {
  messages: EditorMessages;
  facts: BlockFacts;
  apple: boolean;
  /** Of the interface, for the shortcuts its keyboards can press. */
  locale?: string;
  /** Block types the editor has nodes for and offers. */
  supports: (id: string) => boolean;
  /** Formats of `formats`. */
  allows?: (id: FormatId) => boolean;
  /** False when the host replaced the built-in image. */
  image: boolean;
  /** Blocks from `extensions`. */
  own?: readonly DefinedSpec[];
  /** The pointer was on a link when the menu opened. */
  link?: boolean;
  /** The blocks are selected, so they can also be copied and deleted by key. */
  selected?: boolean;
}

const english = defaultEditorMessages;

function turnInto(options: BlockMenuOptions): BlockActionMenu | null {
  const { messages, facts, apple, locale = '', supports } = options;
  if (!facts.canConvert) return null;
  const { turnInto: label } = messages.writing;
  const targets = menuBlockSpecs.filter(
    (spec) =>
      (textBlockSpecs.includes(spec) || spec.id === 'collapsible') &&
      supports(spec.id)
  );
  const actions = targets.map((spec) =>
    menuAction(
      `turn:${spec.id}`,
      messages.blocks[spec.id] ?? spec.label,
      spec.icon,
      [label, english.writing.turnInto, spec.label, spec.id, spec.hint ?? ''],
      {
        isActive: spec.id === facts.type,
        shortcut: blockShortcutLabel(spec.id, apple, messages.keys, locale),
      }
    )
  );
  return { id: 'turn', label, icon: RefreshCw, sections: [{ actions }] };
}

function colorMenu({
  messages,
  facts,
  allows = () => true,
}: BlockMenuOptions): BlockActionMenu | null {
  if (!facts.canPaint) return null;
  const { writing, colors, commands } = messages;
  const section = (
    kind: 'text' | 'highlight',
    label: string,
    options: typeof textColors | typeof highlightColors,
    current: string
  ): BlockActionSection => ({
    label,
    actions: options.map(({ id, name }) =>
      menuAction(
        `${kind}:${name}`,
        colors[name],
        kind === 'text' ? Baseline : Highlighter,
        [label, commands.color, english.commands.color, english.colors[name]],
        { color: id, isActive: id === current }
      )
    ),
  });
  const sections = [
    ...(allows('color')
      ? [section('text', writing.textColor, textColors, facts.paint.color)]
      : []),
    ...(allows('backgroundColor')
      ? [
          section(
            'highlight',
            writing.highlightColor,
            highlightColors,
            facts.paint.backgroundColor
          ),
        ]
      : []),
  ];
  if (sections.length === 0) return null;
  return { id: 'color', label: commands.color, icon: Palette, sections };
}

const keyWhenSelected = (
  id: 'copy' | 'delete',
  { selected, apple, messages }: BlockMenuOptions
) => (selected ? blockShortcutText(id, apple, messages.keys) : undefined);

function editActions(options: BlockMenuOptions) {
  const { messages, facts, apple } = options;
  const { writing } = messages;
  const row = (
    id: 'duplicate' | 'moveUp' | 'moveDown',
    name: 'duplicateBlock' | 'moveUp' | 'moveDown',
    icon: LucideIcon
  ) =>
    menuAction(id, writing[name], icon, [english.writing[name]], {
      shortcut: blockShortcutText(id, apple, messages.keys),
    });
  return [
    row('duplicate', 'duplicateBlock', CopyPlus),
    menuAction(
      'copy',
      writing.copyBlock,
      ClipboardCopy,
      [english.writing.copyBlock],
      { shortcut: keyWhenSelected('copy', options) }
    ),
    ...(facts.canMoveUp ? [row('moveUp', 'moveUp', ArrowUp)] : []),
    ...(facts.canMoveDown ? [row('moveDown', 'moveDown', ArrowDown)] : []),
  ];
}

/** The menu of the block handle, without a look. Rows that do not apply are left out. */
export function blockMenu(options: BlockMenuOptions): BlockMenuEntry[][] {
  const { writing } = options.messages;
  const removeLink = menuAction('removeLink', writing.removeLink, Link2Off, [
    english.writing.removeLink,
  ]);
  const remove = menuAction(
    'delete',
    writing.deleteBlock,
    Trash2,
    [english.writing.deleteBlock],
    { isDanger: true, shortcut: keyWhenSelected('delete', options) }
  );
  const { list } = options.messages;
  const numbering =
    options.facts.count === 1 &&
    options.facts.type === 'number' &&
    (options.allows?.('listNumbering') ?? true)
      ? menuAction('numbering', list.numbering, ListOrdered, [
          english.list.numbering,
        ])
      : null;
  const change = [turnInto(options), colorMenu(options), numbering].filter(
    (entry) => entry !== null
  );
  return [
    options.link ? [removeLink] : [],
    change,
    editActions(options),
    options.facts.count === 1 ? [insertBelow(options)] : [],
    [remove],
  ].filter((group) => group.length > 0);
}
