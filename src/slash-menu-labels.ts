import {
  defaultEditorMessages,
  type EditorMessages,
} from './editor-messages.tsx';
import type { SlashItem } from './slash-menu-items.ts';

/** Visible slash labels follow the active locale; English copy stays searchable. */
export function localizeSlashItems(
  items: readonly SlashItem[],
  messages: EditorMessages
): SlashItem[] {
  return items.map((item) => localizeSlashItem(item, messages));
}

export function localizeSlashItem(
  item: SlashItem,
  messages: EditorMessages
): SlashItem {
  const label = messages.slash[item.id] ?? item.label;
  const hint = messages.slashHints[item.id] ?? item.hint;
  return { ...item, label, hint, aliases: slashAliases(item, label, hint) };
}

function slashAliases(item: SlashItem, label: string, hint: string): string[] {
  const seen = new Set<string>();
  const aliases: string[] = [];
  for (const candidate of [
    defaultEditorMessages.slash[item.id],
    defaultEditorMessages.slashHints[item.id],
    item.label,
    item.hint,
    ...(item.aliases ?? []),
  ]) {
    const term = candidate?.trim();
    if (!term || term === label || term === hint || seen.has(term)) continue;
    seen.add(term);
    aliases.push(term);
  }
  return aliases;
}
