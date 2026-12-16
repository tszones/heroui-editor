/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../THIRD_PARTY_NOTICES.md.
 */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { resolveDocScroll } from '../lib/doc-anchor.ts';
import type { DocPage } from '../lib/doc-pages.ts';
import { DocsControls } from './docs/controls.tsx';
import { DocsMobileBar } from './docs/mobile-bar.tsx';
import { DocsPageHeader } from './docs/page-header.tsx';
import { DocsPager } from './docs/pager.tsx';
import { DocsSidebar } from './docs/sidebar.tsx';
import { DocsToc, type Heading } from './docs/toc.tsx';
import { DocsTocBar } from './docs/toc-bar.tsx';
import { useDocHash } from './docs/use-doc-hash.ts';

function useArticleHeadings(slug: string) {
  const articleRef = useRef<HTMLDivElement>(null);
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    const container = articleRef.current;
    if (!container) return;

    const collected: Heading[] = Array.from(
      container.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id]')
    ).map((heading) => ({
      id: heading.id,
      text: heading.textContent?.replace(/#$/, '').trim() ?? '',
      level: heading.tagName === 'H2' ? 2 : 3,
    }));

    setHeadings(collected);
    setActiveId(collected[0]?.id ?? '');
  }, [slug]);

  useEffect(() => {
    if (headings.length === 0) return;

    const elements = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((element): element is HTMLElement => element !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (left, right) =>
              left.boundingClientRect.top - right.boundingClientRect.top
          );
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: [0, 1] }
    );

    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [headings]);

  return { articleRef, headings, activeId, setActiveId };
}

/**
 * Restores the fragment (or the top) after cross-page and hash-only
 * navigations. A plain same-page anchor link (`<a href="#tables">`) scrolls
 * natively, but a cross-page link such as `/docs/blocks#tables` only updates
 * the URL through the SPA router and never scrolls, and hash-only history
 * changes never re-render through wouter's pathname snapshot. This syncs the
 * window scroll position, an external system, once the article is mounted or
 * the hash changes.
 */
function useDocScroll(
  articleRef: ReturnType<typeof useArticleHeadings>['articleRef'],
  slug: string,
  hash: string,
  setActiveId: (id: string) => void
) {
  useEffect(() => {
    const container = articleRef.current;
    if (!container) return;

    const target = resolveDocScroll(hash, (id) => document.getElementById(id));

    if (target.kind === 'top') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    // The TOC should name the landed section even before the observer catches
    // up with the programmatic scroll.
    setActiveId(target.id);

    // Wait a frame so the heading's scroll-margin and any preceding layout
    // settle before aligning to it.
    const frame = requestAnimationFrame(() => {
      document.getElementById(target.id)?.scrollIntoView({ block: 'start' });
    });

    return () => cancelAnimationFrame(frame);
  }, [articleRef, hash, setActiveId, slug]);
}

export function DocsShell({
  page,
  children,
}: {
  page: DocPage;
  children: ReactNode;
}) {
  const hash = useDocHash();
  const { articleRef, headings, activeId, setActiveId } = useArticleHeadings(
    page.slug
  );
  useDocScroll(articleRef, page.slug, hash, setActiveId);
  return (
    <div className="docs-shell">
      <DocsMobileBar currentSlug={page.slug} />

      <aside className="docs-sidebar">
        <DocsSidebar currentSlug={page.slug} />
      </aside>

      <DocsControls />
      <DocsTocBar title={page.title} headings={headings} activeId={activeId} />

      <article className="docs-main docs-article">
        <DocsPageHeader page={page} />
        <div ref={articleRef} className="docs-prose">
          {children}
        </div>
        <DocsPager slug={page.slug} />
        <footer className="text-xs text-muted">
          <a href="/licenses/NOTICE.txt" className="hover:text-foreground">
            Licenses & notices
          </a>
        </footer>
      </article>

      <aside className="docs-toc">
        <DocsToc headings={headings} activeId={activeId} />
      </aside>
    </div>
  );
}
