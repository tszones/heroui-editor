import type { MenuSessionRule } from './menu-session-rules.ts';
import type { SlashItem } from './slash-menu-items.ts';
import { LONGEST_TEXT, menuItems } from './slash-menu-rule.ts';
import {
  $readTriggerMenuMatch,
  type TriggerMenuMatch,
} from './trigger-menu-match.ts';

/** After a space, in a sentence, a list, a heading or a table cell. */
function $readSentenceMatch(menu: MenuSessionRule): TriggerMenuMatch | null {
  const match = $readTriggerMenuMatch([menu]);
  return match && match.text.length <= LONGEST_TEXT ? match : null;
}

/** Offers only what stands in a sentence, where a block cannot start. */
export function sentenceMenuRule(
  items: readonly SlashItem[],
  run: (item: SlashItem) => void,
  ariaLabel: string
): MenuSessionRule {
  const inline = items.filter(({ isInline }) => isInline);
  return {
    trigger: '/',
    kind: 'slash',
    ariaLabel,
    disabled: inline.length === 0,
    hideWhenEmpty: true,
    $match: $readSentenceMatch,
    items: ({ query }) => menuItems(query, inline, run),
  };
}
