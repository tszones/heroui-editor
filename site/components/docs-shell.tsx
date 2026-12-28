/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../THIRD_PARTY_NOTICES.md.
 */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useMessages } from '../i18n/provider.tsx';
import { anchorId, followInstallSection, resolveDocScroll } from '../lib/doc-anchor.ts';
import type { DocPage } from '../lib/doc-pages.ts';
import { startAtTop } from '../lib/start-page.ts';
import { DocsControls } from './docs/controls.tsx';
import { DocsMobileBar } from './docs/mobile-bar.tsx';
import { DocsPageHeader } from './docs/page-header.tsx';
import { DocsPager } from './docs/pager.tsx';
import { DocsSidebar } from './docs/sidebar.tsx';
import { TEMPLATE_INDEX } from './docs/template-nav.tsx';
import { DocsToc, type Heading } from './docs/toc.tsx';
import { DocsTocBar } from './docs/toc-bar.tsx';
import { useDocHash } from './docs/use-doc-hash.ts';
import '../docs-prose.css';
import '../docs-examples.css';
import '../docs-demo-controls.css';
import '../docs/blocks-tables.css';

function useArticleHeadings(slug: string) {
  const articleRef = useRef<HTMLDivElement>(null);
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    const container = articleRef.current;
    if (!container) return;

    const collect = () => {
      const collected: Heading[] = Array.from(
        container.querySelectorAll<HTMLHeadingElement>(pageHeadings)
      ).map((heading) => ({
        id: heading.id,
        text: heading.textContent?.replace(/#$/, '').trim() ?? '',
        level: heading.tagName === 'H2' ? 2 : 3,
      }));
      setHeadings(collected);
      setActiveId(collected[0]?.id ?? '');
    };
    collect();
    const observer = new MutationObserver(collect);
    observer.observe(container, { childList: true });
    return () => observer.disconnect();
  }, [slug]);

  useEffect(() => {
    if (headings.length === 0) return;

    const elements = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((element): element is HTMLElement => element !== null);

    // The current section is the last one that started above the line a third
    // of the way down. At the end of the page it is the last one on screen,
    // since a short section never gets up to that line.
    const update = () => {
      const { scrollHeight } = document.documentElement;
      const atEnd = window.scrollY + window.innerHeight >= scrollHeight - 2;
      const line = window.innerHeight * (atEnd ? 1 : 0.35);
      const started = elements.filter(
        (element) => element.getBoundingClientRect().top <= line
      );
      const current = started.at(-1) ?? elements[0];
      setActiveId(current?.id ?? '');
    };
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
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
  headingCount: number,
  hash: string,
  setActiveId: (id: string) => void
) {
  const id = anchorId(hash);
  const section = slug === 'installation' && (id === 'add-the-editor' || id === 'fix-setup') ? id : null;
  const revision = section ? 0 : headingCount;
  useEffect(() => {
    const container = articleRef.current;
    if (!container) return;

    if (section) {
      setActiveId(section);
      return followInstallSection(container, section);
    }
    const target = resolveDocScroll(hash, (id) => document.getElementById(id));

    if (target.kind === 'top') {
      startAtTop();
      return;
    }

    // The TOC should name the landed section even before the observer catches
    // up with the programmatic scroll.
    setActiveId(target.id);

    // Give mounted editor previews their first layout before aligning a
    // deferred article's fragment with the heading's scroll margin.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        document.getElementById(target.id)?.scrollIntoView({ block: 'start' });
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [articleRef, hash, setActiveId, slug, section, revision]);
}

type DocsShellProps = {
  page: { slug: string; title: string; description: string };
  template?: boolean;
  templateIndex?: boolean;
  examples?: boolean;
  exampleSlug?: string;
  children: ReactNode;
};

export function DocsShell({
  page,
  template = false,
  templateIndex = false,
  examples = false,
  exampleSlug,
  children,
}: DocsShellProps) {
  const t = useMessages();
  const hash = useDocHash();
  const { articleRef, headings, activeId, setActiveId } = useArticleHeadings(
    page.slug
  );
  useDocScroll(articleRef, page.slug, headings.length, hash, setActiveId);
  const currentTemplate = template
    ? templateIndex
      ? TEMPLATE_INDEX
      : page.slug
    : undefined;
  const currentExample = examples ? (exampleSlug ?? page.slug) : undefined;
  return (
    <div className="docs-shell" data-has-toc={examples ? 'false' : 'true'}>
      <DocsMobileBar
        currentSlug={template || examples ? undefined : page.slug}
        currentTemplate={currentTemplate}
        examples={examples}
        exampleSlug={currentExample}
      />

      <div className="docs-sidebar">
        <DocsSidebar
          currentSlug={template || examples ? undefined : page.slug}
          currentTemplate={currentTemplate}
          examples={examples}
          exampleSlug={currentExample}
        />
      </div>

      <DocsControls />
      {examples ? null : (
        <DocsTocBar
          title={page.title}
          headings={headings}
          activeId={activeId}
        />
      )}

      <article className="docs-main docs-article">
        <DocsPageHeader
          page={page}
          template={template}
          templateIndex={templateIndex}
          examples={examples}
        />
        <div ref={articleRef} className="docs-prose">
          {children}
        </div>
        <DocsPager slug={page.slug} template={template} examples={examples} />
        <footer className="text-xs text-muted">
          <a href="/licenses/NOTICE.txt" className="hover:text-foreground">
            {t.shell.licenses}
          </a>
        </footer>
      </article>

      {examples ? null : (
        <div className="docs-toc">
          <DocsToc headings={headings} activeId={activeId} />
        </div>
      )}
    </div>
  );
}

/** A sample document on the page has headings of its own. */
const pageHeadings = ':is(h2, h3)[id]:not([data-editor-reader] *)';
