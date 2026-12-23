/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import {
  localizedExamplesInSidebarOrder,
  localizedTemplates,
} from '../../i18n/localized-catalog.ts';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import { cn } from '../../lib/cn.ts';
import { getDocNeighbours } from '../../lib/docs.ts';

type PagerPage = { slug: string; title: string };

function neighbourPages(
  entries: PagerPage[],
  slug: string
): { previous?: PagerPage; next?: PagerPage } {
  const index = entries.findIndex((entry) => entry.slug === slug);
  if (index === -1) return {};
  return {
    previous: entries[index - 1],
    next: entries[index + 1],
  };
}

function pagerAriaLabel(
  t: ReturnType<typeof useI18n>['t'],
  compact: boolean,
  examples: boolean
) {
  // The two pagers of a page need different names.
  if (!compact) return t.pager.label;
  return examples ? t.pager.examplesLabel : t.pager.compactLabel;
}

function pagerEntries(
  locale: ReturnType<typeof useI18n>['locale'],
  template: boolean,
  examples: boolean
): PagerPage[] | undefined {
  if (!examples && !template) return undefined;
  const entries = examples
    ? localizedExamplesInSidebarOrder(locale)
    : localizedTemplates(locale);
  return entries.map((entry) => ({ slug: entry.id, title: entry.title }));
}

export function DocsPager({
  slug,
  compact = false,
  template = false,
  examples = false,
}: {
  slug: string;
  compact?: boolean;
  template?: boolean;
  examples?: boolean;
}) {
  const { locale, t } = useI18n();
  const entries = pagerEntries(locale, template, examples);
  const { previous, next } = entries
    ? neighbourPages(entries, slug)
    : getDocNeighbours(slug, locale);
  if (!previous && !next) return null;

  return (
    <nav
      aria-label={pagerAriaLabel(t, compact, examples)}
      data-pager={examples ? 'examples' : undefined}
      className={
        compact
          ? 'flex items-center gap-2'
          : 'my-10 flex items-center justify-between gap-4'
      }
    >
      <PageLink
        page={previous}
        compact={compact}
        template={template}
        examples={examples}
      />
      <PageLink
        page={next}
        compact={compact}
        template={template}
        examples={examples}
        isNext
      />
    </nav>
  );
}

function PageLink({
  page,
  compact,
  template,
  examples,
  isNext = false,
}: {
  page?: PagerPage;
  compact: boolean;
  template?: boolean;
  examples?: boolean;
  isNext?: boolean;
}) {
  const { t } = useI18n();
  const Arrow = isNext ? ArrowRight : ArrowLeft;
  if (!page)
    return compact ? (
      <span
        aria-hidden="true"
        className="docs-pill docs-icon-button opacity-40"
      >
        <Arrow className="size-3.5" />
      </span>
    ) : null;

  const basePath = examples ? '/examples' : template ? '/blocks' : '/docs';
  const label = examples
    ? isNext
      ? t.pager.nextExample
      : t.pager.previousExample
    : isNext
      ? t.pager.next
      : t.pager.previous;
  return (
    <Link
      href={`${basePath}/${page.slug}`}
      aria-label={formatMessage(label, { title: page.title })}
      className={cn(
        'docs-pill min-w-0',
        compact
          ? 'docs-icon-button'
          : 'h-9 max-w-[calc(50%-0.5rem)] gap-2 px-4 text-sm',
        !compact && isNext && 'ms-auto flex-row-reverse'
      )}
    >
      <Arrow className="size-3.5 shrink-0" aria-hidden="true" />
      {compact ? null : <span className="truncate">{page.title}</span>}
    </Link>
  );
}
