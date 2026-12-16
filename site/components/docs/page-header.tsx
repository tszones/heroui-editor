/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import type { DocPage } from '../../lib/doc-pages.ts';
import { CopyButton } from '../copy-button.tsx';
import { DocsPager } from './pager.tsx';

export function DocsPageHeader({ page }: { page: DocPage }) {
  const markdown = '/docs/' + page.slug + '.md';
  return (
    <section className="mb-6 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="text-[30px] leading-9 font-semibold tracking-[-0.022em] text-foreground">
          {page.title}
        </h1>
        <div className="docs-page-actions">
          <a
            href={markdown}
            aria-label={'View ' + page.title + ' as Markdown'}
            className="text-sm text-muted hover:text-foreground hover:underline"
          >
            Markdown
          </a>
          <CopyButton
            label="Copy page"
            className="docs-pill"
            value={async () => {
              const response = await fetch(markdown);
              if (
                !response.ok ||
                response.headers.get('content-type')?.includes('text/html')
              ) {
                throw new Error('Markdown unavailable');
              }
              return response.text();
            }}
          />
          <DocsPager slug={page.slug} compact />
        </div>
      </div>
      <p className="max-w-[560px] text-base leading-6 text-[var(--docs-fg-muted)]">
        {page.description}
      </p>
    </section>
  );
}
