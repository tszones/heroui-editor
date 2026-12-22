/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */

import type { ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';

import { ExamplePreview } from './example-preview.tsx';

/**
 * `example` renders a live example from `site/examples/` with its own source.
 * `children` frames an inline snippet, which is what the block gallery needs.
 */
export function Preview(
  props:
    | { example: string }
    | { children: ReactNode; code?: string; className?: string }
) {
  return 'example' in props ? (
    <ExamplePreview example={props.example} />
  ) : (
    <FramedPreview {...props} />
  );
}

/** Live example frame, matching the HeroUI docs preview shell. */
function FramedPreview({
  children,
  code,
  className,
}: {
  children: ReactNode;
  code?: string;
  className?: string;
}) {
  return (
    <div className="docs-preview not-prose my-6 w-full min-w-0">
      <div
        className={cn(
          'min-w-0 overflow-hidden rounded-[var(--docs-stage-radius)] bg-background p-4 sm:p-8',
          className
        )}
      >
        {children}
      </div>
      {code ? (
        <pre className="mt-2 overflow-x-auto rounded-[var(--docs-stage-radius)] px-4 py-3 font-mono text-sm leading-6">
          <code>{code}</code>
        </pre>
      ) : null}
    </div>
  );
}
