import {
  ArrowDown,
  ArrowUp,
  Baseline,
  ClipboardCopy,
  CopyPlus,
  Highlighter,
  ImagePlus,
  Link2Off,
  type LucideIcon,
  Palette,
  Plus,
  RefreshCw,
  Table2,
  Trash2,
} from 'lucide-react';
import type { BlockFacts } from './block-facts.ts';
import { blockShortcutText } from './block-keys.ts';
import { menuBlockSpecs, textBlockSpecs } from './block-registry.ts';
import { blockShortcutLabel } from './block-shortcuts.ts';
import {
  defaultEditorMessages,
  type EditorMessages,
} from './editor-messages.tsx';
import { formatMessage } from './message-format.ts';
import { searchText } from './search-text.ts';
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
  /** Block types the editor has nodes for. */
  supports: (id: string) => boolean;
  /** False when the host replaced the built-in image. */
  image: boolean;
  /** The pointer was on a link when the menu opened. */
  link?: boolean;
  /** The blocks are selected, so they can also be copied and deleted by key. */
  selected?: boolean;
}

const english = defaultEditorMessages;

/** One entry with the words that find it. */
export function menuAction(
  id: string,
  label: string,
  icon: LucideIcon,
  names: string[],
  more: Partial<BlockAction> = {}
): BlockAction {
  const terms = searchText([label, ...names].join(' '));
  return { id, label, icon, terms, ...more };
}

function turnInto(options: BlockMenuOptions): BlockActionMenu | null {
  const { messages, facts, apple, supports } = options;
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
        shortcut: blockShortcutLabel(spec.id, apple, messages.keys),
      }
    )
  );
  return { id: 'turn', label, icon: RefreshCw, sections: [{ actions }] };
}

function colorMenu({
  messages,
  facts,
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
  return {
    id: 'color',
    label: commands.color,
    icon: Palette,
    sections: [
      section('text', writing.textColor, textColors, facts.paint.color),
      section(
        'highlight',
        writing.highlightColor,
        highlightColors,
        facts.paint.backgroundColor
      ),
    ],
  };
}

function insertBelow(options: BlockMenuOptions): BlockActionMenu {
  const { messages, supports, image } = options;
  const { writing, blocks } = messages;
  const insert = (id: string, label: string, icon: LucideIcon, name: string) =>
    menuAction(
      `insert:${id}`,
      label,
      icon,
      [writing.insertBelow, english.writing.insertBelow, name, id],
      { name: formatMessage(writing.insertBlockBelow, { block: label }) }
    );
  const actions = menuBlockSpecs
    .filter(({ id }) => supports(id))
    .map(({ id, label, icon }) => insert(id, blocks[id] ?? label, icon, label));
  actions.push(insert('table', writing.table, Table2, 'Table'));
  if (image) actions.push(insert('image', writing.image, ImagePlus, 'Image'));
  return {
    id: 'insert',
    label: writing.insertBelow,
    icon: Plus,
    sections: [{ actions }],
  };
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
  const change = [turnInto(options), colorMenu(options)].filter(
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
