import { lazy, Suspense } from 'react';

import { DocsBodyBoundary, DocsLoading } from '../components/docs/loading.tsx';
import { DocsShell } from '../components/docs-shell.tsx';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { getDocPage } from '../lib/docs.ts';
import { NotFoundPage } from './not-found.tsx';

const DocsContent = lazy(() =>
  import('../components/docs/content.tsx').then((module) => ({
    default: module.DocsContent,
  }))
);

export function DocsPage({ slug }: { slug?: string }) {
  const { locale, t } = useI18n();
  const page = getDocPage(slug, locale);
  if (!page) return <NotFoundPage />;

  return (
    <DocsShell key={`${locale}:${page.slug}`} page={page}>
      <Seo
        title={`${page.title} | HeroUI Editor`}
        description={page.description}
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
