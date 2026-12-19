import {
  LexicalTypeaheadMenuPlugin,
  MenuOption,
} from '@lexical/react/LexicalTypeaheadMenuPlugin';
import { useCallback, useMemo, useState } from 'react';
import { useLocale } from 'react-aria-components';
import { useEditorMessages } from './editor-messages.tsx';
import { renderSuggestionMenu } from './suggestion-menu-panel.tsx';
import {
  $acceptSuggestion,
  $suggestionMatch,
  type Suggestion,
  type SuggestionSources,
  suggest,
} from './suggestions.ts';
import { $readTriggerMenuMatch } from './trigger-menu-match.ts';
import type { SuggestionMenuDefinition } from './trigger-menu-types.ts';

class Option extends MenuOption {
  constructor(readonly item: Suggestion) {
    super(item.mentionId ?? item.label);
  }
}

type BuiltinSuggestionMenuProps = SuggestionSources & {
  excludedMenus?: readonly SuggestionMenuDefinition[];
};

export function SuggestionMenu(props: BuiltinSuggestionMenuProps) {
  const { emoji, mentions, completions, excludedMenus } = props;
  const [query, setQuery] = useState<string | null>(null);
  const { writing } = useEditorMessages();
  const { direction } = useLocale();
  const sources = useMemo(
    () => ({ emoji, mentions, completions }),
    [emoji, mentions, completions]
  );
  const options = useMemo(
    () =>
      query
        ? suggest(query, sources)
            .slice(0, 8)
            .map((item) => new Option(item))
        : [],
    [query, sources]
  );
  const trigger = useCallback(
    (text: string) =>
      excludedMenus && $readTriggerMenuMatch(excludedMenus)
        ? null
        : $suggestionMatch(text, sources),
    [sources, excludedMenus]
  );
  const render = useMemo(
    () =>
      renderSuggestionMenu({
        direction: direction === 'rtl' ? 'rtl' : 'ltr',
        writingLabel: writing.suggestions,
      }),
    [direction, writing.suggestions]
  );
  return (
    <LexicalTypeaheadMenuPlugin
      anchorClassName="z-50"
      triggerFn={trigger}
      options={options}
      onQueryChange={setQuery}
      menuRenderFn={render}
      onSelectOption={(option, node, close) => {
        if (node) $acceptSuggestion(node, option.item);
        close();
      }}
    />
  );
}
