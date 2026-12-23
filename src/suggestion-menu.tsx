import { useMemo } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { useEmojiNames } from './emoji-names.ts';
import { suggestionMenuRule } from './suggestion-menu-rule.ts';
import type { SuggestionSources } from './suggestions.ts';
import { $readTriggerMenuMatch } from './trigger-menu-match.ts';
import type { SuggestionMenuDefinition } from './trigger-menu-types.ts';
import { MenuSession } from './trigger-menus.tsx';

type BuiltinSuggestionMenuProps = SuggestionSources & {
  excludedMenus?: readonly SuggestionMenuDefinition[];
};

export function SuggestionMenu({
  emoji,
  mentions,
  completions,
  excludedMenus,
}: BuiltinSuggestionMenuProps) {
  const { writing } = useEditorMessages();
  const { names, ask } = useEmojiNames();
  const menus = useMemo(() => {
    const rule = suggestionMenuRule(
      {
        emoji,
        mentions,
        completions,
        emojiNames: names,
        askEmojiNames: ask,
      },
      writing.suggestions
    );
    const read = rule.$match;
    return [
      {
        ...rule,
        $match: (menu: typeof rule) =>
          excludedMenus && $readTriggerMenuMatch(excludedMenus)
            ? null
            : (read?.(menu) ?? null),
      },
    ];
  }, [
    emoji,
    mentions,
    completions,
    excludedMenus,
    writing.suggestions,
    names,
    ask,
  ]);
  return <MenuSession menus={menus} />;
}
