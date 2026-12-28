/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { LayoutTemplate, SquarePen } from 'lucide-react';
import { type Ref, useImperativeHandle } from 'react';
import { Link, useLocation } from 'wouter';

import { useI18n } from '../../i18n/provider.tsx';
import { type DocSearchResult, searchDocs } from '../../lib/doc-search.ts';
import { siteSearchIndexFor } from '../../lib/search-index.ts';
import { navigateToDocSearchResult } from '../../lib/search-navigation.ts';
import type { SiteSearchPage } from '../../lib/site-search.ts';
import { useLibrary } from '../../ui/library-context.ts';

export type SearchActions = { move: (step: number) => void; submit: () => void };

export function DocsSearchResults({
  ref,
  query,
  position,
  onMove,
  onClose,
}: {
  ref?: Ref<SearchActions>;
  query: string;
  position: number;
  onMove: (position: number) => void;
  onClose: () => void;
}) {
  const { locale } = useI18n();
  const [, navigate] = useLocation();
  const library = useLibrary();
  const matches = searchDocs(siteSearchIndexFor(locale, library), query);
  const active = matches[position] ? position : 0;
  const openResult = (href: string) => {
    navigateToDocSearchResult(href, navigate);
    onClose();
  };
  // No commands exist until these exact results have committed.
  useImperativeHandle(ref, () => ({
    move(step) {
      if (matches.length) onMove((active + step + matches.length) % matches.length);
    },
    submit() {
      if (matches[active]) openResult(matches[active].href);
    },
  }));
  return <SearchResults active={active} matches={matches} query={query} onNavigate={openResult} />;
}

function revealResult(element: HTMLAnchorElement | null) {
  element?.scrollIntoView?.({ block: 'nearest' });
}

function SearchResults({
  active,
  matches,
  query,
  onNavigate,
}: {
  active: number;
  matches: DocSearchResult<SiteSearchPage>[];
  query: string;
  onNavigate: (href: string) => void;
}) {
  const t = useI18n().t;
  return (
    <>
      <nav aria-label={t.search.resultsLabel} className="docs-search-results">
        {matches.map((page, index) => {
          const Icon =
            page.icon ??
            (page.kind === 'examples' ? SquarePen : LayoutTemplate);
          return (
            <Link
              key={page.href}
              href={page.href}
              className="docs-search-result"
              data-kind={page.kind}
              aria-current={index === active || undefined}
              ref={index === active ? revealResult : undefined}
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
