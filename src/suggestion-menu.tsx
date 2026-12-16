import {
  LexicalTypeaheadMenuPlugin,
  MenuOption,
  type MenuRenderFn,
} from '@lexical/react/LexicalTypeaheadMenuPlugin';
import { useCallback, useMemo, useState } from 'react';
import { useLocale } from 'react-aria-components';
import { createPortal } from 'react-dom';
import { useEditorMessages } from './editor-messages.tsx';
import {
  $acceptSuggestion,
  $suggestionMatch,
  type Suggestion,
  type SuggestionSources,
  suggest,
} from './suggestions.ts';

class Option extends MenuOption {
  constructor(readonly item: Suggestion) {
    super(item.mentionId ?? item.label);
  }
}

export function SuggestionMenu({
  emoji,
  mentions,
  completions,
}: SuggestionSources) {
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
    (text: string) => $suggestionMatch(text, sources),
    [sources]
  );
  const render: MenuRenderFn<Option> = (anchor, menu) => {
    if (!anchor.current || !menu.options.length) return null;
    return createPortal(
      <fieldset
        dir={direction}
        aria-label={writing.suggestions}
        className="max-h-56 w-56 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-separator bg-overlay p-1 text-foreground shadow-overlay"
      >
        {menu.options.map((option, index) => (
          <button
            type="button"
            tabIndex={-1}
            key={option.key}
            ref={(element) => option.setRefElement(element)}
            role="option"
            id={'typeahead-item-' + index}
            aria-selected={menu.selectedIndex === index}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm aria-selected:bg-default"
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => menu.setHighlightedIndex(index)}
            onClick={() => menu.selectOptionAndCleanUp(option)}
          >
            {option.item.label.startsWith(':') ? option.item.text : null}
            <span className="truncate">{option.item.label}</span>
          </button>
        ))}
      </fieldset>,
      anchor.current
    );
  };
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
