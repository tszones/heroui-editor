/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button } from '@heroui/react';
import { Search } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { onSearchShortcut } from '../../lib/search-shortcut.ts';
import { loadPart } from '../../lib/stale-build.ts';

const DocsSearchModal = lazy(async () => ({
  default: (await loadPart(() => import('./search-modal.tsx'))).DocsSearchModal,
}));

function prefetchSearch() {
  void import('./search-modal.tsx');
}

export function DocsSearch() {
  const { t } = useI18n();
  const [isOpen, setOpen] = useState(false);
  const [activated, setActivated] = useState(false);
  const [query, setQuery] = useState('');
  const changeOpen = (open: boolean) => {
    setOpen(open);
    if (open) setActivated(true);
    else setQuery('');
  };
  const [shortcut] = useState(() => onSearchShortcut(() => changeOpen(true)));
  return (
    <>
      <Button
        ref={shortcut}
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={t.search.trigger}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="docs-pill docs-icon-button"
        onPress={() => changeOpen(true)}
        onPointerEnter={prefetchSearch}
        onFocus={prefetchSearch}
      >
        <Search aria-hidden="true" />
      </Button>
      {activated ? (
        <Suspense fallback={null}>
          <DocsSearchModal
            isOpen={isOpen}
            onOpenChange={changeOpen}
            query={query}
            onQueryChange={setQuery}
          />
        </Suspense>
      ) : null}
    </>
  );
}
