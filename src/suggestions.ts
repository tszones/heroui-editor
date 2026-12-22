import { $isCodeNode } from '@lexical/code';
import { $isLinkNode } from '@lexical/link';
import {
  $addUpdateTag,
  $getSelection,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type TextNode,
} from 'lexical';
import type { EditorProps } from './editor-config.ts';
import { $markMention } from './mention.ts';

export { $getMentionId } from './mention.ts';

export type SuggestionSources = Pick<
  EditorProps,
  'emoji' | 'mentions' | 'completions'
>;

// A small offline vocabulary. The inserted value is ordinary Unicode text.
export const emojiList = [
  ['smile', '😊'],
  ['grin', '😀'],
  ['laugh', '😂'],
  ['wink', '😉'],
  ['thinking', '🤔'],
  ['heart', '❤️'],
  ['thumbsup', '👍'],
  ['thumbsdown', '👎'],
  ['wave', '👋'],
  ['clap', '👏'],
  ['celebrate', '🎉'],
  ['fire', '🔥'],
  ['rocket', '🚀'],
  ['star', '⭐'],
  ['eyes', '👀'],
  ['check', '✅'],
  ['cross', '❌'],
  ['warning', '⚠️'],
  ['question', '❓'],
  ['idea', '💡'],
  ['book', '📖'],
  ['memo', '📝'],
  ['pin', '📌'],
  ['calendar', '📅'],
  ['clock', '⏰'],
  ['coffee', '☕'],
  ['sun', '☀️'],
  ['moon', '🌙'],
  ['earth', '🌍'],
  ['rainbow', '🌈'],
  ['cat', '🐱'],
  ['dog', '🐶'],
  ['flower', '🌻'],
  ['tree', '🌳'],
  ['cake', '🎂'],
] as const;

export interface Suggestion {
  label: string;
  text: string;
  mentionId?: string;
}

export function suggest(
  query: string,
  sources: SuggestionSources
): Suggestion[] {
  const prefix = query.toLowerCase();
  const search = prefix.slice(1);
  if (prefix.startsWith(':')) {
    if (!sources.emoji) return [];
    return emojiList
      .filter(([name]) => name.includes(search))
      .map(([name, text]) => ({ label: ':' + name + ':', text }));
  }
  if (prefix.startsWith('@')) {
    return (sources.mentions ?? [])
      .filter(
        ({ id, name }) =>
          id && name.trim() && name.toLowerCase().includes(search)
      )
      .map(({ id, name }) => ({
        label: name,
        text: '@' + name,
        mentionId: id,
      }));
  }
  if (prefix.length < 2) return [];
  return (sources.completions ?? [])
    .filter(
      (term) =>
        term.length > prefix.length && term.toLowerCase().startsWith(prefix)
    )
    .map((term) => ({ label: term, text: term }));
}

export function $suggestionMatch(text: string, sources: SuggestionSources) {
  const selection = $getSelection();
  if (
    !$isRangeSelection(selection) ||
    !selection.isCollapsed() ||
    selection.hasFormat('code')
  )
    return null;
  const anchor = selection.anchor.getNode();
  if (
    anchor.getParents().some((node) => $isCodeNode(node) || $isLinkNode(node))
  )
    return null;
  const query =
    /(?:^|[\s(])([@:][\p{L}\p{M}\p{N}_-]{0,48}|[\p{L}\p{M}]{2,48})$/u.exec(
      text
    )?.[1];
  if (!query || !suggest(query, sources).length) return null;
  return {
    leadOffset: text.length - query.length,
    matchingString: query,
    replaceableString: query,
  };
}

/** The typeahead plugin has already split just the matched part out of the text. */
export function $acceptSuggestion(node: TextNode, item: Suggestion) {
  $addUpdateTag(HISTORY_PUSH_TAG);
  node.setTextContent(item.text);
  if (item.mentionId) {
    $markMention(node, item.mentionId);
  } else node.selectEnd();
}
