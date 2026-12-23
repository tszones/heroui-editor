import { $getSelection, $isRangeSelection, type LexicalEditor } from 'lexical';
import { isWrittenKorean } from './ime.ts';
import { composesEveryWord } from './ime-words.ts';
import { announceEmptyMenu } from './menu-empty.ts';
import {
  $readTriggerMenuMatch,
  type TriggerMenuMatch,
} from './trigger-menu-match.ts';
import type {
  SuggestionMenuDefinition,
  SuggestionMenuItem,
} from './trigger-menu-types.ts';

/** Internal adapters keep matching and insertion policy outside the session lifecycle. */
export interface MenuSessionRule extends SuggestionMenuDefinition {
  kind?: 'slash' | 'suggestion';
  $match?: (menu: MenuSessionRule) => TriggerMenuMatch | null;
  $select?: (
    match: TriggerMenuMatch,
    item: SuggestionMenuItem,
    editor: LexicalEditor
  ) => void;
  wrapNavigation?: boolean;
  selectOnTab?: boolean;
  hideWhenEmpty?: boolean;
  /** Show the last results until new ones arrive. */
  keepItems?: boolean;
}

export function $readMenuSessionMatch(
  menus: readonly MenuSessionRule[]
): TriggerMenuMatch | null {
  const custom = menus.filter((menu) => !menu.$match);
  const match = $readTriggerMenuMatch(custom);
  if (match) return match;
  for (const menu of menus) {
    if (menu.disabled || !menu.$match) continue;
    if (
      menu.kind === 'slash' &&
      custom.some(
        (candidate) => candidate.trigger === '/' && !candidate.disabled
      )
    )
      continue;
    const builtin = menu.$match(menu);
    if (builtin) return builtin;
  }
  return null;
}

/** Nothing while the text is read-only or an input method is choosing a word. */
export function readOpenMatch(
  editor: LexicalEditor,
  menus: readonly MenuSessionRule[]
): TriggerMenuMatch | null {
  if (!editor.isEditable()) return null;
  const match = editor
    .getEditorState()
    .read(() => $readMenuSessionMatch(menus), { editor });
  return match && canFollow(editor, match) ? match : null;
}

/** Whether the text of a menu says what is meant while a word is composed. */
export const canFollow = (
  editor: LexicalEditor,
  { text }: TriggerMenuMatch
): boolean =>
  !editor.isComposing() || composesEveryWord() || isWrittenKorean(text);

export function $selectMenuSessionItem(
  match: TriggerMenuMatch,
  item: SuggestionMenuItem,
  editor: LexicalEditor
) {
  if (match.menu.$select) {
    match.menu.$select(match, item, editor);
    return;
  }
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  selection.anchor.set(match.startKey, match.startOffset, 'text');
  selection.focus.set(match.endKey, match.endOffset, 'text');
  selection.removeText();
  const context = { editor, query: match.query, item };
  if (match.menu.onSelect) match.menu.onSelect(context);
  else item.command(editor);
}

/** Items may arrive at once or later; a failed source shows none. */
export function loadItems(
  menu: MenuSessionRule,
  context: Parameters<MenuSessionRule['items']>[0],
  done: (items: readonly SuggestionMenuItem[]) => void
) {
  const resolve = (items: readonly SuggestionMenuItem[]) => {
    if (!context.signal.aborted)
      announceEmptyMenu(context.editor, context.query, items.length);
    done(items);
  };
  try {
    const items = menu.items(context);
    if (items instanceof Promise || 'then' in items)
      Promise.resolve(items).then(resolve, () => resolve([]));
    else resolve(items);
  } catch {
    resolve([]);
  }
}
