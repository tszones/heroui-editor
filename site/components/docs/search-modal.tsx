/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Modal } from '@heroui/react';
import { lazy, Suspense, useRef, useState } from 'react';

import { useI18n } from '../../i18n/provider.tsx';
import { loadPart } from '../../lib/stale-build.ts';
import { DocsBodyBoundary, DocsLoadingSkeleton } from './loading.tsx';
import type { SearchActions } from './search-dialog.tsx';
import { DocsSearchInput } from './search-field.tsx';

const DocsSearchResults = lazy(async () => ({
  default: (await loadPart(() => import('./search-dialog.tsx')))
    .DocsSearchResults,
}));

export function DocsSearchFallback() {
  const { t } = useI18n();
  return (
    <div className="min-h-24 p-4">
      <DocsLoadingSkeleton label={t.loading} />
    </div>
  );
}

/** Keep the same native input while the results and their index load. */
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
  const actions = useRef<SearchActions>(null);
  const [position, setPosition] = useState(0);
  const close = () => {
    setPosition(0);
    onOpenChange(false);
  };
  return (
    <Modal isOpen={isOpen} onOpenChange={(open) => open ? onOpenChange(true) : close()}>
      <Modal.Backdrop className="docs-search-backdrop">
        <Modal.Container placement="top" className="docs-search-container">
          <Modal.Dialog
            aria-label={t.search.dialog}
            className="docs-search-dialog"
          >
            <DocsSearchInput
              query={query}
              onChange={(text) => { setPosition(0); onQueryChange(text); }}
              onMove={(step) => actions.current?.move(step)}
              onSubmit={() => actions.current?.submit()}
              onClose={close}
            />
            <DocsBodyBoundary copy={t.docsLoading} className="p-4">
              <Suspense fallback={<DocsSearchFallback />}>
                <DocsSearchResults
                  ref={actions}
                  query={query}
                  position={position}
                  onMove={setPosition}
                  onClose={close}
                />
              </Suspense>
            </DocsBodyBoundary>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
