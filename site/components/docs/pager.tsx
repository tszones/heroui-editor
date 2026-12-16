/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { cn } from '../../lib/cn.ts';

import type { DocPage } from '../../lib/doc-pages.ts';
import { getDocNeighbours } from '../../lib/docs.ts';

export function DocsPager({
  slug,
  compact = false,
}: {
  slug: string;
  compact?: boolean;
}) {
  const { previous, next } = getDocNeighbours(slug);
  if (!previous && !next) return null;

  return (
    <nav
      aria-label={compact ? 'Adjacent pages' : 'Page navigation'}
      className={
        compact
          ? 'flex items-center gap-2'
          : 'my-10 flex items-center justify-between gap-4'
      }
    >
      <PageLink page={previous} compact={compact} />
      <PageLink page={next} compact={compact} isNext />
    </nav>
  );
}

function PageLink({
  page,
  compact,
  isNext = false,
}: {
  page?: DocPage;
  compact: boolean;
  isNext?: boolean;
}) {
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
      href={`/docs/${page.slug}`}
      aria-label={`${isNext ? 'Next' : 'Previous'} page: ${page.title}`}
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
