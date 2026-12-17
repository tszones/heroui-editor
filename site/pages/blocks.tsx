import { lazy, Suspense } from 'react';
import { TemplateIndex } from '../components/blocks/template-index.tsx';
import { DocsBodyBoundary, DocsLoading } from '../components/docs/loading.tsx';
import { DocsShell } from '../components/docs-shell.tsx';
import { localizedBlocks } from '../i18n/localized-catalog.ts';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { NotFoundPage } from './not-found.tsx';

const BlockStage = lazy(() =>
  import('../components/blocks/block-stage.tsx').then((module) => ({
    default: module.BlockStage,
  }))
);

export function BlocksPage({ slug }: { slug?: string }) {
  const { locale, t } = useI18n();
  const entries = localizedBlocks(locale);
  if (slug === undefined) {
    return (
      <DocsShell
        key={`${locale}:templates`}
        page={{
          slug: 'templates',
          title: t.templates.title,
          description: t.templates.description,
        }}
        template
        templateIndex
      >
        <Seo
          title={`${t.templates.title} | HeroUI Editor`}
          description={t.templates.metaDescription}
        />
        <TemplateIndex entries={entries} />
      </DocsShell>
    );
  }
  const entry = entries.find((item) => item.id === slug);
  if (!entry) return <NotFoundPage />;

  return (
    <DocsShell
      key={`${locale}:${entry.id}`}
      page={{
        slug: entry.id,
        title: entry.title,
        description: entry.description,
      }}
      template
    >
      <Seo
        title={t.templates.pageTitle.replace('{title}', entry.title)}
        description={entry.description}
        type="article"
      />
      <DocsBodyBoundary key={`${locale}:${entry.id}`} copy={t.docsLoading}>
        <Suspense fallback={<DocsLoading />}>
          <BlockStage entry={entry} />
        </Suspense>
      </DocsBodyBoundary>
    </DocsShell>
  );
}
