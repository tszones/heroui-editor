/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Blocks, BookOpen } from 'lucide-react';
import { Link } from 'wouter';

import { getDocPage } from '../../lib/docs.ts';
import { SiteBrand } from '../site-brand.tsx';
import { DocsNavList } from './nav-list.tsx';

export function DocsSidebar({
  currentSlug,
  onNavigate,
}: {
  currentSlug: string;
  onNavigate?: () => void;
}) {
  const isComponent = getDocPage(currentSlug)?.group === 'Components';

  return (
    <>
      <div className="docs-sidebar-header">
        <div className="docs-sidebar-brand">
          <SiteBrand />
        </div>
        <nav
          aria-label="Documentation sections"
          className="docs-section-switch"
        >
          <Link
            href="/docs/introduction"
            data-active={!isComponent}
            onClick={onNavigate}
          >
            <BookOpen aria-hidden="true" /> Docs
          </Link>
          <Link
            href="/docs/editor"
            data-active={isComponent}
            onClick={onNavigate}
          >
            <Blocks aria-hidden="true" /> Components
          </Link>
        </nav>
      </div>
      <div className="docs-sidebar-viewport">
        <nav aria-label="Documentation" className="docs-sidebar-nav">
          <DocsNavList currentSlug={currentSlug} onNavigate={onNavigate} />
        </nav>
      </div>
    </>
  );
}
