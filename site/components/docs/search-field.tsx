/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { SearchField } from '@heroui/react';

export function DocsSearchInput({
  query,
  onChange,
  onSubmit,
}: {
  query: string;
  onChange: (query: string) => void;
  onSubmit: () => void;
}) {
  return (
    <SearchField
      aria-label="Search documentation"
      value={query}
      onChange={onChange}
      className="docs-search-field"
      onSubmit={onSubmit}
    >
      <SearchField.Group>
        <SearchField.SearchIcon />
        <SearchField.Input
          autoFocus
          placeholder="Search documentation…"
          className="w-full min-w-0"
        />
        <SearchField.ClearButton aria-label="Clear search" />
      </SearchField.Group>
    </SearchField>
  );
}
