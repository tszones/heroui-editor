import { lazy, Suspense } from 'react';
import { TemplateIndex } from '../components/blocks/template-index.tsx';
import { DocsBodyBoundary, DocsLoading } from '../components/docs/loading.tsx';
import { DocsShell } from '../components/docs-shell.tsx';
import { LoadingIcon } from '../components/loading-icon.tsx';
import { WithoutScript } from '../components/without-script.tsx';
import { localizedBlocks } from '../i18n/localized-catalog.ts';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { loadPart } from '../lib/stale-build.ts';
import { NotFoundPage } from './not-found.tsx';
import '../route-utilities/blocks.css';

const BlockStage = lazy(async () => ({
  default: (
    await loadPart(() => import('../components/blocks/block-stage.tsx'))
  ).BlockStage,
}));
const EmailWorkbench = lazy(async () => ({
  default: (
    await loadPart(() => import('../components/blocks/email-workbench.tsx'))
  ).EmailWorkbench,
}));

function EmailWorkbenchLoading() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[50svh] items-center justify-center">
      <LoadingIcon size="lg" label={t.loading} />
    </div>
  );
}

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
          description: '',
        }}
        template
        templateIndex
      >
        <Seo
          title={t.templates.metaTitle}
          description={t.templates.metaDescription}
          noindex
        />
        <TemplateIndex />
      </DocsShell>
    );
  }
  const entry = entries.find((item) => item.id === slug);
  if (!entry) return <NotFoundPage />;
  if (entry.id === 'email-editor') {
    return (
      <>
        <Seo
          title={t.templates.pageTitle.replace('{title}', entry.title)}
          description={entry.description}
          type="article"
          noindex
        />
        <WithoutScript text={entry.description} />
        <Suspense fallback={<EmailWorkbenchLoading />}>
          <EmailWorkbench />
        </Suspense>
      </>
    );
  }

  return (
    <DocsShell
      key={`${locale}:${entry.id}`}
      page={{
        slug: entry.id,
        title: entry.title,
        description: '',
      }}
      template
    >
      <Seo
        title={t.templates.pageTitle.replace('{title}', entry.title)}
        description={entry.description}
        type="article"
        noindex={entry.access === 'retired'}
      />
      <WithoutScript text={entry.description} />
      <DocsBodyBoundary key={`${locale}:${entry.id}`} copy={t.docsLoading}>
        <Suspense fallback={<DocsLoading />}>
          <BlockStage entry={entry} />
        </Suspense>
      </DocsBodyBoundary>
    </DocsShell>
  );
}
