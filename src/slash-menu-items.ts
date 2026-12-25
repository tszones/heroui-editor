import {
  $getSelection,
  $isRangeSelection,
  $onUpdate,
  type BaseSelection,
  type LexicalEditor,
} from 'lexical';
import { ImagePlus, Table2 } from 'lucide-react';
import { $enterNewBlock } from './block-enter-new.ts';
import { $insertDocumentBlock } from './block-insert.ts';
import { menuBlockSpecs } from './block-registry.ts';
import type { BlockSpec } from './block-spec.ts';
import { setBlockType } from './block-type-command.ts';
import { divider } from './built-in/divider.ts';
import { blockSearchTerms } from './chinese-search.ts';
import { insertHorizontalRule } from './horizontal-rule.ts';
import { searchText } from './search-text.ts';
import { $makeRoom } from './slash-place.ts';
import { insertTable } from './table-insert-command.ts';

type OpenImage = (selection: BaseSelection | null) => void;

export interface SlashItem {
  id: string;
  label: string;
  hint: string;
  icon: BlockSpec['icon'];
  /** Section of the menu, for blocks from `extensions`. */
  group?: 'text' | 'insert' | 'layout';
  /** Stands in a sentence, so the menu also offers it where no block can be. */
  isInline?: boolean;
  /**
   * What happens when the line has text already: the item turns a `line` of its
   * own into something, or adds a `block`, now or `later` after a dialog.
   * Anything else runs at the caret.
   */
  place?: 'line' | 'block' | 'later';
  /** English labels and hints kept searchable after the visible copy is localized. */
  aliases?: readonly string[];
  run: (
    editor: LexicalEditor,
    openImage: OpenImage,
    selection: BaseSelection | null
  ) => void;
}

/**
 * Text blocks replace the current block; insert-only blocks are appended at the
 * caret. The registry decides which, so a new block needs no entry here.
 */
export function blockItem(spec: BlockSpec): SlashItem {
  return {
    id: spec.id,
    label: spec.label,
    hint: spec.hint ?? '',
    icon: spec.icon,
    place: spec.transform || spec.command ? 'line' : 'block',
    run: (editor) => {
      if (spec.transform || spec.command) {
        setBlockType(editor, spec.id);
        return;
      }
      // The slash menu already runs inside an update, so insert synchronously.
      const node = spec.create();
      $insertDocumentBlock(node);
      $enterNewBlock(editor, node);
    },
  };
}

/** Every item. The menu leaves out the heading levels the editor does not offer. */
export const slashItems: SlashItem[] = [
  ...menuBlockSpecs.map(blockItem),
  {
    id: 'table',
    label: 'Table',
    hint: '3 × 3',
    icon: Table2,
    place: 'block',
    run: (editor) => insertTable(editor),
  },
  {
    id: 'image',
    label: 'Image',
    hint: '',
    icon: ImagePlus,
    place: 'later',
    run: (_, openImage, selection) => $onUpdate(() => openImage(selection)),
  },
  {
    id: divider.type,
    label: divider.label,
    hint: divider.hint,
    icon: divider.icon,
    place: 'block',
    run: insertHorizontalRule,
  },
];

export function filterSlashItems(
  query: string,
  items: readonly SlashItem[] = slashItems,
  { keepSpace = false } = {}
): SlashItem[] {
  const normalized = searchText(keepSpace ? query.trimStart() : query.trim());
  if (normalized.length === 0) return [...items];
  // A pinyin keyboard shows the letters in groups until a word is chosen.
  const letters = normalized.replace(/\s+/gu, '');
  return items.filter((item) => {
    const aliasText = item.aliases?.join(' ') ?? '';
    const haystack = searchText(
      `${item.label} ${item.hint} ${item.id} ${aliasText} ${blockSearchTerms(item.id)}`
    );
    return (
      haystack.includes(normalized) ||
      (!keepSpace && haystack.includes(letters))
    );
  });
}

/**
 * An item that opens a dialog waits with `$onUpdate`. The update below puts the
 * caret into the text, and would take it back from the first field.
 */
export function runSlashItem(
  editor: LexicalEditor,
  item: SlashItem,
  openImage: OpenImage
): void {
  editor.update(
    () => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      item.run(editor, openImage, $makeRoom(item, selection));
    },
    { tag: 'heroui-editor:slash-menu' }
  );
}
