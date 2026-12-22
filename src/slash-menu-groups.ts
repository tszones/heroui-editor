import type { LucideIcon } from 'lucide-react';
import { blockSpec } from './block-registry.ts';
import type { EditorMessages } from './editor-messages.tsx';
import type { SlashItem } from './slash-menu-items.ts';

export type SlashMenuGroupId =
  | 'text'
  | 'heading'
  | 'list'
  | 'layout'
  | 'insert';

export interface SlashMenuItem {
  /** Block id such as `h2`, or an insert such as `table`. */
  id: string;
  label: string;
  /** Markdown marker or size, for example `##`. May be empty. */
  hint: string;
  icon: LucideIcon;
  group: SlashMenuGroupId;
}

export interface SlashMenuGroup {
  id: SlashMenuGroupId;
  label: string;
  items: SlashMenuItem[];
}

const order: readonly SlashMenuGroupId[] = [
  'text',
  'heading',
  'list',
  'insert',
  'layout',
];
const text = new Set(['paragraph', 'quote', 'pullQuote', 'code']);
const list = new Set(['bullet', 'number', 'check']);

function groupOf(id: string): SlashMenuGroupId {
  if (text.has(id)) return 'text';
  if (list.has(id)) return 'list';
  if (/^h[1-6]$/.test(id)) return 'heading';
  return blockSpec(id) ? 'layout' : 'insert';
}

export function slashMenuItem({
  id,
  label,
  hint,
  icon,
  group,
}: SlashItem): SlashMenuItem {
  return { id, label, hint, icon, group: group ?? groupOf(id) };
}

/** Items by kind, in menu order, without empty groups. */
export function groupSlashMenu(
  items: readonly SlashMenuItem[],
  { commands }: EditorMessages
): SlashMenuGroup[] {
  const labels: Record<SlashMenuGroupId, string> = {
    text: commands.textBlocks,
    heading: commands.headings,
    list: commands.lists,
    insert: commands.insertBlocks,
    layout: commands.layoutBlocks,
  };
  return order
    .map((id) => ({
      id,
      label: labels[id],
      items: items.filter(({ group }) => group === id),
    }))
    .filter((group) => group.items.length > 0);
}

const RECENT = 5;
let recent: readonly string[] = [];

/** Shared by the editors on a page and forgotten on reload. */
export function rememberSlashItem(id: string): void {
  recent = [id, ...recent.filter((item) => item !== id)].slice(0, RECENT);
}

export const recentSlashItems = () => recent;
