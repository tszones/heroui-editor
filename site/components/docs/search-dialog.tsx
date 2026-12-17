/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Link, useLocation } from 'wouter';

import { useI18n } from '../../i18n/provider.tsx';
import type { DocPage } from '../../lib/doc-pages.ts';
import { type DocSearchResult, searchDocs } from '../../lib/doc-search.ts';
import { docSearchIndexFor } from '../../lib/search-index.ts';
import { navigateToDocSearchResult } from '../../lib/search-navigation.ts';
import { DocsSearchInput } from './search-field.tsx';

export function DocsSearchDialog({
  query,
  onQueryChange,
  onClose,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  onClose: () => void;
}) {
  const { locale } = useI18n();
  const [, navigate] = useLocation();
  const matches = searchDocs(docSearchIndexFor(locale), query);
  const close = () => {
    onClose();
  };
  const openResult = (href: string) => {
    navigateToDocSearchResult(href, navigate);
    close();
  };

  return (
    <>
      <DocsSearchInput
        query={query}
        onChange={onQueryChange}
        onClose={close}
        onSubmit={() => {
          if (!matches[0]) return;
          openResult(matches[0].href);
        }}
      />
      <SearchResults matches={matches} query={query} onNavigate={openResult} />
    </>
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
  const t = useI18n().t;
  return (
    <>
      <nav aria-label={t.search.resultsLabel} className="docs-search-results">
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
          <p className="docs-search-empty">
            {t.search.empty.replace('{query}', query)}
          </p>
        ) : null}
      </nav>
      <footer className="docs-search-footer">
        <span>
          {matches.length}{' '}
          {matches.length === 1 ? t.search.pageSingular : t.search.pagePlural}
        </span>
        <span>{t.search.escape}</span>
      </footer>
    </>
  );
}
