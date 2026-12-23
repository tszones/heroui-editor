import {
  $getEditor,
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
} from 'lexical';
import type { MenuSessionRule } from './menu-session-rules.ts';
import {
  $acceptSuggestion,
  $suggestionMatch,
  type SuggestionSources,
  suggest,
} from './suggestions.ts';
import { isTriggerClaimed } from './trigger-claims.ts';
import type { TriggerMenuMatch } from './trigger-menu-match.ts';
import { keyOf } from './trigger-signs.ts';

/** Preserve typeahead's node-local matching and text-entity boundary. */
function $readSuggestionMatch(
  menu: MenuSessionRule,
  sources: SuggestionSources
): TriggerMenuMatch | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || selection.anchor.type !== 'text')
    return null;
  const node = selection.anchor.getNode();
  if (!$isTextNode(node) || !node.isSimpleText() || node.hasFormat('code'))
    return null;
  const text = node.getTextContent().slice(0, selection.anchor.offset);
  const match = $suggestionMatch(text, sources);
  if (!match) return null;
  // A menu of the host answers this character instead.
  if (isTriggerClaimed($getEditor(), keyOf(match.matchingString[0] ?? '')))
    return null;
  const previous = node.getPreviousSibling();
  if (
    match.leadOffset === 0 &&
    $isTextNode(previous) &&
    previous.isTextEntity()
  )
    return null;
  return {
    menu,
    query: match.matchingString,
    text: match.replaceableString,
    startKey: node.getKey(),
    startOffset: match.leadOffset,
    endKey: node.getKey(),
    endOffset: selection.anchor.offset,
  };
}

export function suggestionMenuRule(
  sources: SuggestionSources,
  ariaLabel: string
): MenuSessionRule {
  return {
    trigger: '',
    kind: 'suggestion',
    ariaLabel,
    maxHeight: 224,
    wrapNavigation: true,
    selectOnTab: true,
    hideWhenEmpty: true,
    $match: (menu) => $readSuggestionMatch(menu, sources),
    // Keep the matched node's formatting, mention state and token + trailing space.
    $select: (match, item, editor) => {
      const node = $getNodeByKey(match.startKey);
      if (!$isTextNode(node)) return;
      const parts = node.splitText(match.startOffset, match.endOffset);
      const matched = parts[match.startOffset === 0 ? 0 : 1];
      if (!matched) return;
      matched.selectEnd();
      item.command(editor);
    },
    items: ({ query }) =>
      suggest(query, sources)
        .slice(0, 8)
        .map((item) => ({
          title: item.label,
          icon: item.icon,
          command: () => {
            const selection = $getSelection();
            if (!$isRangeSelection(selection)) return;
            const node = selection.anchor.getNode();
            if ($isTextNode(node)) $acceptSuggestion(node, item);
          },
        })),
  };
}
