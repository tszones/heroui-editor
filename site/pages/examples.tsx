import { ExamplePreview } from '../components/docs/example-preview.tsx';
import { DocsShell } from '../components/docs-shell.tsx';
import { localizedExamples } from '../i18n/localized-catalog.ts';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { NotFoundPage } from './not-found.tsx';

export function ExamplePage({ slug }: { slug?: string }) {
  const { locale, t } = useI18n();
  const entry = localizedExamples(locale).find((item) => item.id === slug);
  if (!entry) return <NotFoundPage />;

  const page = {
    slug: entry.id,
    title: entry.title,
    description: entry.description,
  };
  return (
    <DocsShell
      key={`${locale}:${entry.id}`}
      page={page}
      examples
      exampleSlug={entry.id}
    >
      <Seo
        title={`${entry.title} | ${t.examples.title} | HeroUI Editor`}
        description={entry.description}
        type="article"
      />
      <ExamplePreview key={entry.id} example={entry.id} />
    </DocsShell>
  );
}
