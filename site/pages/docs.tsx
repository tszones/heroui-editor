import { lazy, Suspense } from 'react';

import { DocsBodyBoundary, DocsLoading } from '../components/docs/loading.tsx';
import { DocsShell } from '../components/docs-shell.tsx';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { getDocPage } from '../lib/docs.ts';
import { starterGuide } from '../lib/starter-guide.ts';
import { useLibrary } from '../ui/library-context.ts';
import { loadPart } from '../lib/stale-build.ts';
import { NotFoundPage } from './not-found.tsx';
import '../route-utilities/docs.css';

const DocsContent = lazy(async () => ({
  default: (await loadPart(() => import('../components/docs/content.tsx')))
    .DocsContent,
}));

type SearchTitle = { title: string; description: string };

export function DocsPage({ slug }: { slug?: string }) {
  const { locale, t } = useI18n();
  const library = useLibrary();
  const page = getDocPage(slug, locale);
  if (!page) return <NotFoundPage standalone />;

  // A guide without its own search title uses the one in the catalog.
  const searchTitles: Partial<Record<string, SearchTitle>> =
    t.searchTitles.docs;
  const search = library === 'shadcn' && page.slug === 'installation'
    ? starterGuide(locale)
    : searchTitles[page.slug] ?? page;
  return (
    <DocsShell key={`${locale}:${page.slug}`} page={page}>
      <Seo
        title={`${search.title} | HeroUI Editor`}
        description={search.description}
        type="article"
      />
      <DocsBodyBoundary key={`${locale}:${page.slug}`} copy={t.docsLoading}>
        <Suspense fallback={<DocsLoading />}>
          <DocsContent slug={page.slug} />
        </Suspense>
      </DocsBodyBoundary>
    </DocsShell>
  );
}
