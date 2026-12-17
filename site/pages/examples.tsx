import { Button } from '@heroui/react';
import { Link } from 'wouter';
import { ExamplePreview } from '../components/docs/example-preview.tsx';
import {
  ExamplesEmptyState,
  ExamplesSearch,
} from '../components/examples/examples-controls.tsx';
import type { Locale } from '../i18n/config.ts';
import { localizedExamples } from '../i18n/localized-catalog.ts';
import type { Messages } from '../i18n/messages/index.ts';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import {
  type ExampleFilter,
  exampleFilters,
  examplesFor,
} from '../lib/example-query.ts';
import { useExampleQuery } from '../lib/use-example-query.ts';

function renderExampleFilters(
  t: Messages,
  locale: Locale,
  filter: ExampleFilter,
  query: string,
  setParam: (
    key: string,
    value: string | null,
    options?: { replace?: boolean }
  ) => void
) {
  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-2">
        {exampleFilters.map((item) => {
          const count = examplesFor(item, '', locale).length;
          return (
            <Button
              key={item}
              size="sm"
              className="examples-filter"
              aria-pressed={filter === item}
              variant="ghost"
              onPress={() => setParam('category', item === 'All' ? null : item)}
            >
              {t.examples.categories[item]} {count}
            </Button>
          );
        })}
      </div>
      <ExamplesSearch
        query={query}
        onQuery={(value) => setParam('q', value || null, { replace: true })}
      />
    </div>
  );
}

function ExamplesRelatedLinks() {
  const { t } = useI18n();
  const links = [
    { href: '/docs/introduction', label: t.examples.docsLink },
    { href: '/docs/blocks', label: t.examples.blocksGuideLink },
    { href: '/playground?preset=writing', label: t.examples.openPlayground },
    { href: '/blocks', label: t.examples.templatesLink },
  ];
  return (
    <nav
      aria-label={t.examples.docsLink}
      className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm"
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="text-accent hover:underline hover:underline-offset-4"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function ExamplesPage() {
  const { locale, t } = useI18n();
  const {
    exampleCount,
    filter,
    query,
    sourceExample,
    entries,
    setParam,
    clearQuery,
  } = useExampleQuery();
  const visibleIds = new Set(entries.map((entry) => entry.id));
  const catalog = localizedExamples(locale);

  return (
    <div className="examples-page site-container py-14 sm:py-20">
      <Seo
        title={`${t.examples.title} | HeroUI Editor`}
        description={t.examples.metaDescription}
      />
      <div className="max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          {t.examples.title}
        </h1>
        <p className="mt-4 text-base leading-7 text-muted">
          {t.examples.description}
        </p>
        <ExamplesRelatedLinks />
      </div>
      {renderExampleFilters(t, locale, filter, query, setParam)}
      <p className="mt-4 text-xs text-muted" aria-live="polite">
        {formatMessage(t.examples.showing, {
          shown: entries.length,
          total: exampleCount,
          matching: query.trim()
            ? formatMessage(t.examples.matching, { query: query.trim() })
            : '',
        })}
      </p>
      {entries.length === 0 ? (
        <ExamplesEmptyState query={query} onClear={clearQuery} />
      ) : null}
      <div className="docs-example-grid mt-10 grid items-start gap-x-6 gap-y-5 lg:grid-cols-2">
        {/* Keep each editor mounted so filtering and search preserve drafts and history. */}
        {catalog.map((entry) => (
          <ExamplePreview
            key={entry.id}
            hidden={!visibleIds.has(entry.id)}
            example={entry.id}
            title={entry.title}
            description={entry.description}
            controls={false}
            headingLevel={2}
            sourceOpen={sourceExample === entry.id}
            onSourceOpenChange={(open) =>
              setParam('example', open ? entry.id : null, { replace: !open })
            }
          />
        ))}
      </div>
    </div>
  );
}
