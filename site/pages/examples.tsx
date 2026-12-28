import { ArrowRight } from 'lucide-react';
import { Suspense } from 'react';
import { Link } from 'wouter';
import { useExampleCode } from '../components/docs/example-modules.ts';
import { ExamplePreview } from '../components/docs/example-preview.tsx';
import { DocsBodyBoundary, DocsLoading } from '../components/docs/loading.tsx';
import { DocsShell } from '../components/docs-shell.tsx';
import { WithoutScript } from '../components/without-script.tsx';
import { localizedExamples } from '../i18n/localized-catalog.ts';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { exampleCategories } from '../lib/example-entry.ts';
import { NotFoundPage } from './not-found.tsx';
import '../route-utilities/examples.css';

/** Every example by title. A phone has no sidebar to find them in. */
export function ExamplesPage() {
  const { locale, t } = useI18n();
  const examples = localizedExamples(locale);
  const { title, categories, metaDescription } = t.examples;
  return (
    <DocsShell examples page={{ slug: '', title, description: '' }}>
      <Seo title={`${title} | HeroUI Editor`} description={metaDescription} />
      {exampleCategories.map((category) => (
        <section
          key={category}
          aria-labelledby={`examples-${category}`}
          className="first-of-type:[&_h2]:mt-0"
        >
          <h2 id={`examples-${category}`}>{categories[category]}</h2>
          <ul className="not-prose grid list-none gap-x-8 ps-0 sm:grid-cols-2 xl:grid-cols-3">
            {examples
              .filter((entry) => entry.category === category)
              .map((entry) => (
                <li key={entry.id} className="m-0 border-t border-separator">
                  <Link
                    href={`/examples/${entry.id}`}
                    className="group flex min-h-12 items-center justify-between gap-4 py-3 text-sm font-medium"
                  >
                    <span className="group-hover:underline group-hover:underline-offset-4">
                      {entry.title}
                    </span>
                    <ArrowRight
                      className="size-4 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </DocsShell>
  );
}

function ExampleBody({ id, text }: { id: string; text: string }) {
  return (
    <>
      <WithoutScript text={text} code={useExampleCode(id)} />
      <ExamplePreview example={id} />
    </>
  );
}

export function ExamplePage({ slug }: { slug?: string }) {
  const { locale, t } = useI18n();
  const entry = localizedExamples(locale).find((item) => item.id === slug);
  if (!entry) return <NotFoundPage standalone />;

  const { title, description } = entry;
  const page = { slug: entry.id, title, description };
  return (
    <DocsShell
      key={`${locale}:${entry.id}`}
      page={page}
      examples
      exampleSlug={entry.id}
    >
      <Seo
        title={formatMessage(t.searchTitles.exampleTitle, { title })}
        description={formatMessage(t.searchTitles.exampleDescription, {
          description,
        })}
        type="article"
      />
      <DocsBodyBoundary copy={t.docsLoading}>
        <Suspense fallback={<DocsLoading />}>
          <ExampleBody id={entry.id} text={description} />
        </Suspense>
      </DocsBodyBoundary>
    </DocsShell>
  );
}
