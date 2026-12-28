/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, SearchField } from '@heroui/react';
import { X } from 'lucide-react';
import { useMessages } from '../../i18n/provider.tsx';

function focusSearch(input: HTMLInputElement | null) {
  input?.focus({ preventScroll: true });
}

export function DocsSearchInput({
  query,
  onChange,
  onSubmit,
  onMove,
  onClose,
}: {
  query: string;
  onChange: (query: string) => void;
  onSubmit: () => void;
  onMove: (step: number) => void;
  onClose: () => void;
}) {
  const t = useMessages();
  return (
    <div className="docs-search-input-row">
      <SearchField
        aria-label={t.search.inputLabel}
        value={query}
        onChange={onChange}
        className="docs-search-field"
        onSubmit={onSubmit}
      >
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input
            ref={focusSearch}
            onKeyDownCapture={(event) => {
              // Leave candidate selection and confirmation to the native IME.
              if (event.nativeEvent.isComposing || event.keyCode === 229) event.stopPropagation();
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                onMove(event.key === 'ArrowDown' ? 1 : -1);
                return;
              }
              if (event.key !== 'Escape') return;
              event.preventDefault();
              onClose();
            }}
            placeholder={t.search.placeholder}
            className="w-full min-w-0"
          />
          {query ? (
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label={t.search.clear}
              className="docs-search-clear"
              onPress={() => onChange('')}
            >
              <X aria-hidden="true" className="size-3.5" />
            </Button>
          ) : null}
        </SearchField.Group>
      </SearchField>
      <Button
        size="sm"
        variant="ghost"
        className="docs-search-close"
        aria-label={t.search.close}
        onPress={onClose}
      >
        {t.search.closeButton}
      </Button>
    </div>
  );
}
