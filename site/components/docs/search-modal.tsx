/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Modal } from '@heroui/react';
import { lazy, Suspense } from 'react';

import { useI18n } from '../../i18n/provider.tsx';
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

/** The search dialog shell, fetched the first time the visitor opens search. */
export function DocsSearchModal({
  isOpen,
  onOpenChange,
  query,
  onQueryChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const { t } = useI18n();
  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Backdrop className="docs-search-backdrop">
        <Modal.Container placement="top" className="docs-search-container">
          <Modal.Dialog
            aria-label={t.search.dialog}
            className="docs-search-dialog"
          >
            <DocsBodyBoundary copy={t.docsLoading} className="p-4">
              <Suspense fallback={<DocsSearchFallback />}>
                <DocsSearchDialog
                  query={query}
                  onQueryChange={onQueryChange}
                  onClose={() => onOpenChange(false)}
                />
              </Suspense>
            </DocsBodyBoundary>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
