/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { LayoutTemplate, SquarePen } from 'lucide-react';
import { Link, useLocation } from 'wouter';

import { useI18n } from '../../i18n/provider.tsx';
import { type DocSearchResult, searchDocs } from '../../lib/doc-search.ts';
import { siteSearchIndexFor } from '../../lib/search-index.ts';
import { navigateToDocSearchResult } from '../../lib/search-navigation.ts';
import type { SiteSearchPage } from '../../lib/site-search.ts';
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
  const matches = searchDocs(siteSearchIndexFor(locale), query);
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
  matches: DocSearchResult<SiteSearchPage>[];
  query: string;
  onNavigate: (href: string) => void;
}) {
  const t = useI18n().t;
  return (
    <>
      <nav aria-label={t.search.resultsLabel} className="docs-search-results">
        {matches.map((page) => {
          const Icon =
            page.icon ??
            (page.kind === 'templates' ? LayoutTemplate : SquarePen);
          return (
            <Link
              key={page.href}
              href={page.href}
              className="docs-search-result"
              data-kind={page.kind}
              onClick={(event) => {
                event.preventDefault();
                onNavigate(page.href);
              }}
            >
              <Icon className="size-4" aria-hidden="true" />
              <div>
                <span className="docs-search-heading">
                  <strong>{page.title}</strong>
                  <span className="docs-search-kind">
                    {t.search.kinds[page.kind]}
                  </span>
                </span>
                <p>{page.sectionTitle ?? page.description}</p>
              </div>
            </Link>
          );
        })}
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
