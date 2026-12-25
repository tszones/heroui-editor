import { $isCodeNode } from '@lexical/code';
import { $isLinkNode } from '@lexical/link';
import {
  $addUpdateTag,
  $getSelection,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type TextNode,
} from 'lexical';
import { emojiTerms } from './chinese-search.ts';
import { zhEmojiNames } from './locales/zh-cn-emoji.ts';
import type { EditorProps } from './editor-config.ts';
import { $markMention } from './mention.ts';
import { searchText } from './search-text.ts';
import { keyOf } from './trigger-signs.ts';

export { $getMentionId } from './mention.ts';

export type SuggestionSources = Pick<
  EditorProps,
  'emoji' | 'mentions' | 'completions'
> & {
  /** Names in the language of the editor. */
  emojiNames?: Record<string, string>;
  /** Downloads those names, once somebody looks for an emoji. */
  askEmojiNames?: () => void;
  /** From `defineInline`, listed after the people. */
  more?: (query: string) => readonly Suggestion[];
};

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

/** Finds emoji by the names of the language and by the English ones. */
export function findEmoji(search: string, names: Record<string, string> = {}) {
  const typed = searchText(search);
  return emojiList
    .filter(([name, text]) =>
      searchText(
        `${name} ${names[text] ?? ''} ${zhEmojiNames[text] ?? ''} ${emojiTerms[name] ?? ''}`
      ).includes(typed)
    )
    .map(([name, text]) => ({ text, name, own: names[text]?.split(' ')[0] }));
}

export interface Suggestion {
  label: string;
  icon?: string;
  text: string;
  mentionId?: string;
  /** Puts something else than text in the place of what was typed. */
  $insert?(typed: TextNode): void;
}

export function suggest(
  query: string,
  sources: SuggestionSources
): Suggestion[] {
  const [sign = ''] = query;
  const prefix = (keyOf(sign) + query.slice(sign.length)).toLowerCase();
  const search = prefix.slice(1);
  if (prefix.startsWith(':')) {
    if (!sources.emoji) return [];
    sources.askEmojiNames?.();
    return findEmoji(search, sources.emojiNames).map(({ text, name, own }) => ({
      label: own ?? `:${name}:`,
      icon: text,
      text,
    }));
  }
  if (prefix.startsWith('@')) {
    const person = searchText(search);
    const people = (sources.mentions ?? [])
      .filter(
        ({ id, name }) => id && name.trim() && searchText(name).includes(person)
      )
      .map(({ id, name }) => ({
        label: name,
        text: '@' + name,
        mentionId: id,
      }));
    return [...people, ...(sources.more?.(search) ?? [])];
  }
  if (prefix.length < 2) return [];
  return (sources.completions ?? [])
    .filter(
      (term) =>
        term.length > prefix.length && term.toLowerCase().startsWith(prefix)
    )
    .map((term) => ({ label: term, text: term }));
}

/**
 * What was typed after the start of a line, a space or `(`. Chinese and Japanese
 * have no spaces, so there `@` may also follow a character or a comma. French has
 * a space before every colon, so in a line `:` waits for the first letter.
 */
const typed =
  /(?:^|[\s(](?![:：]$)|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー，。、；：！？（）」』¿¡](?=[@＠]))([@＠:：][\p{L}\p{M}\p{N}_-]{0,48}|[\p{L}\p{M}]{2,48})$/u;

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
  const query = typed.exec(text)?.[1];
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
  if (item.$insert) {
    item.$insert(node);
    return;
  }
  node.setTextContent(item.text);
  if (item.mentionId) {
    $markMention(node, item.mentionId);
  } else node.selectEnd();
}
