/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Link } from 'wouter';

import { useI18n } from '../../i18n/provider.tsx';
import { docGroups, docPagesForLocale } from '../../lib/doc-pages.ts';

export function DocsNavList({
  currentSlug,
  onNavigate,
}: {
  currentSlug?: string;
  onNavigate?: () => void;
}) {
  const { locale, t } = useI18n();
  const pages = docPagesForLocale(locale);
  return (
    <>
      {docGroups.map((group) => (
        <div key={group} className="docs-nav-section">
          <p className="docs-nav-group">{t.docGroups[group]}</p>
          {pages
            .filter((page) => page.group === group)
            .map((page) => (
              <Link
                key={page.slug}
                href={`/docs/${page.slug}`}
                aria-current={page.slug === currentSlug ? 'page' : undefined}
                className="docs-nav-row"
                onClick={onNavigate}
              >
                <page.icon aria-hidden="true" />
                {page.title}
              </Link>
            ))}
        </div>
      ))}
    </>
  );
}
