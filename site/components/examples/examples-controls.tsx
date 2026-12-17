import { Button, SearchField } from '@heroui/react';
import { useMessages } from '../../i18n/provider.tsx';

export function ExamplesSearch({
  query,
  onQuery,
}: {
  query: string;
  onQuery: (query: string) => void;
}) {
  const t = useMessages();
  return (
    <SearchField
      aria-label={t.examples.searchLabel}
      value={query}
      onChange={onQuery}
      className="w-full sm:max-w-64"
    >
      <SearchField.Group>
        <SearchField.SearchIcon />
        <SearchField.Input
          placeholder={t.examples.searchPlaceholder}
          className="w-full min-w-0"
        />
        <SearchField.ClearButton aria-label={t.examples.searchClear} />
      </SearchField.Group>
    </SearchField>
  );
}

export function ExamplesEmptyState({
  query,
  onClear,
}: {
  query: string;
  onClear: () => void;
}) {
  const t = useMessages();
  return (
    <div className="mt-10 border-t border-separator pt-5 text-sm text-muted">
      <p>{t.examples.emptyMatch.replace('{query}', query.trim())}</p>
      <Button className="mt-3" size="sm" variant="secondary" onPress={onClear}>
        {t.examples.clearSearch}
      </Button>
    </div>
  );
}
