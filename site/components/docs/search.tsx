/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Modal } from '@heroui/react';
import { Search } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { onSearchShortcut } from '../../lib/search-shortcut.ts';
import { loadPart } from '../../lib/stale-build.ts';
import { LoadingIcon } from '../loading-icon.tsx';
import { DocsBodyBoundary } from './loading.tsx';

const DocsSearchDialog = lazy(async () => ({
  default: (await loadPart(() => import('./search-dialog.tsx')))
    .DocsSearchDialog,
}));

export function DocsSearchFallback() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-24 items-center justify-center p-4">
      <LoadingIcon size="md" label={t.loading} />
    </div>
  );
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
    <Modal isOpen={isOpen} onOpenChange={changeOpen}>
      <Button
        ref={shortcut}
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={t.search.trigger}
        className="docs-pill docs-icon-button"
      >
        <Search aria-hidden="true" />
      </Button>
      <Modal.Backdrop className="docs-search-backdrop">
        <Modal.Container placement="top" className="docs-search-container">
          <Modal.Dialog
            aria-label={t.search.dialog}
            className="docs-search-dialog"
          >
            {activated ? (
              <DocsBodyBoundary copy={t.docsLoading} className="p-4">
                <Suspense fallback={<DocsSearchFallback />}>
                  <DocsSearchDialog
                    query={query}
                    onQueryChange={setQuery}
                    onClose={() => changeOpen(false)}
                  />
                </Suspense>
              </DocsBodyBoundary>
            ) : null}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
