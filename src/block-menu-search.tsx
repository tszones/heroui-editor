import { Autocomplete, Menu, SearchField } from '@heroui/react';
import { type ReactNode, useState } from 'react';
import { announce } from './announce.ts';
import { searchBlockMenu } from './block-menu-filter.ts';
import type { BlockMenuEntry } from './block-menu-model.ts';
import { actionSections } from './block-menu-rows.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { useEditorComposer } from './use-editor-instance.ts';

export const listClassName =
  'min-h-0 flex-1 gap-0 overflow-x-hidden overflow-y-auto overscroll-contain p-1 [scrollbar-width:thin]';

export interface MenuViewProps {
  menu: BlockMenuEntry[][];
  label: string;
  onAction: (id: string) => void;
}

/** Search field over the actions. Typing lists every match in one level. */
export function SearchableMenu({
  children,
  ...props
}: MenuViewProps & {
  autoFocus?: boolean;
  /** Shown while nothing is typed. */
  children: ReactNode;
}) {
  const { menu, label, onAction } = props;
  const editor = useEditorComposer();
  const { writing } = useEditorMessages();
  const [query, setQuery] = useState('');
  const find = (words: string) =>
    words.trim() ? searchBlockMenu(menu, words) : null;
  const results = find(query);
  const onSearch = (words: string) => {
    setQuery(words);
    if (find(words)?.length === 0 && results?.length !== 0)
      announce(editor, writing.noResults);
  };
  return (
    <Autocomplete.Filter inputValue={query} onInputChange={onSearch}>
      <SearchField
        aria-label={writing.searchActions}
        autoFocus={props.autoFocus}
        className="shrink-0 border-b border-separator p-1.5"
      >
        <SearchField.Group className="h-8 rounded-lg border-0 bg-transparent! shadow-none! ring-0! max-sm:h-11 max-sm:bg-default!">
          <SearchField.SearchIcon />
          <SearchField.Input placeholder={writing.searchActions} />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <Menu
        aria-label={label}
        className={listClassName}
        onAction={(key) => onAction(String(key))}
        renderEmptyState={() => (
          <p className="px-2 py-3 text-sm text-muted">{writing.noResults}</p>
        )}
      >
        {results ? actionSections(results) : children}
      </Menu>
    </Autocomplete.Filter>
  );
}
