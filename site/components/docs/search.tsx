/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Modal } from '@heroui/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'wouter';

import type { DocPage } from '../../lib/doc-pages.ts';
import { type DocSearchResult, searchDocs } from '../../lib/doc-search.ts';
import { docSearchIndex } from '../../lib/search-index.ts';
import { navigateToDocSearchResult } from '../../lib/search-navigation.ts';
import { DocsSearchInput } from './search-field.tsx';

export function DocsSearch() {
  const [isOpen, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [, navigate] = useLocation();
  const matches = searchDocs(docSearchIndex, query);
  const openResult = (href: string) => {
    navigateToDocSearchResult(href, navigate);
    setOpen(false);
    setQuery('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={(open) => {
        setOpen(open);
        if (!open) setQuery('');
      }}
    >
      <SearchTrigger />
      <Modal.Backdrop className="docs-search-backdrop">
        <Modal.Container placement="top" className="docs-search-container">
          <Modal.Dialog
            aria-label="Search documentation"
            className="docs-search-dialog"
          >
            <DocsSearchInput
              query={query}
              onChange={setQuery}
              onSubmit={() => {
                if (!matches[0]) return;
                openResult(matches[0].href);
              }}
            />
            <SearchResults
              matches={matches}
              query={query}
              onNavigate={openResult}
            />
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

function SearchTrigger() {
  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label="Search documentation"
      className="docs-pill docs-icon-button"
    >
      <Search aria-hidden="true" />
    </Button>
  );
}

function SearchResults({
  matches,
  query,
  onNavigate,
}: {
  matches: DocSearchResult<DocPage>[];
  query: string;
  onNavigate: (href: string) => void;
}) {
  return (
    <>
      <nav aria-label="Search results" className="docs-search-results">
        {matches.map((page) => (
          <Link
            key={page.slug}
            href={page.href}
            className="docs-search-result"
            onClick={(event) => {
              event.preventDefault();
              onNavigate(page.href);
            }}
          >
            <page.icon className="size-4" aria-hidden="true" />
            <div>
              <strong>{page.title}</strong>
              <p>{page.sectionTitle ?? page.description}</p>
            </div>
          </Link>
        ))}
        {matches.length === 0 ? (
          <p className="docs-search-empty">No pages found for “{query}”.</p>
        ) : null}
      </nav>
      <footer className="docs-search-footer">
        <span>
          {matches.length} {matches.length === 1 ? 'page' : 'pages'}
        </span>
        <span>Esc to close</span>
      </footer>
    </>
  );
}
