import { useMemo } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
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
  const { writing, emojiNames } = useEditorMessages();
  const menus = useMemo(() => {
    const rule = suggestionMenuRule(
      { emoji, mentions, completions, emojiNames },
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
    emojiNames,
  ]);
  return <MenuSession menus={menus} />;
}
