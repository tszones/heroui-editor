/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { localizedBlocks } from '../../i18n/localized-catalog.ts';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import { cn } from '../../lib/cn.ts';
import { getDocNeighbours } from '../../lib/docs.ts';

type PagerPage = { slug: string; title: string };

function templateNeighbours(
  slug: string,
  locale: ReturnType<typeof useI18n>['locale']
): { previous?: PagerPage; next?: PagerPage } {
  const entries = localizedBlocks(locale);
  const index = entries.findIndex((entry) => entry.id === slug);
  if (index === -1) return {};
  const toPage = (entry: (typeof entries)[number]): PagerPage => ({
    slug: entry.id,
    title: entry.title,
  });
  return {
    previous: index > 0 ? toPage(entries[index - 1]) : undefined,
    next: index < entries.length - 1 ? toPage(entries[index + 1]) : undefined,
  };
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
  if (examples) return null;
  const { previous, next } = template
    ? templateNeighbours(slug, locale)
    : getDocNeighbours(slug, locale);
  if (!previous && !next) return null;

  return (
    <nav
      aria-label={compact ? t.pager.compactLabel : t.pager.label}
      className={
        compact
          ? 'flex items-center gap-2'
          : 'my-10 flex items-center justify-between gap-4'
      }
    >
      <PageLink page={previous} compact={compact} template={template} />
      <PageLink page={next} compact={compact} template={template} isNext />
    </nav>
  );
}

function PageLink({
  page,
  compact,
  template,
  isNext = false,
}: {
  page?: PagerPage;
  compact: boolean;
  template?: boolean;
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

  return (
    <Link
      href={`${template ? '/blocks' : '/docs'}/${page.slug}`}
      aria-label={formatMessage(isNext ? t.pager.next : t.pager.previous, {
        title: page.title,
      })}
      className={cn(
        'docs-pill',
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
