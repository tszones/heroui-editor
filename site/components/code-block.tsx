/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../THIRD_PARTY_NOTICES.md.
 */

import { type ComponentPropsWithoutRef, useRef } from 'react';
import { useMessages } from '../i18n/provider.tsx';
import { cn } from '../lib/cn.ts';

import { CopyButton } from './copy-button.tsx';

/** Preserve MDX's build-time Shiki markup and share the example source styling. */
export function CodeBlock({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<'pre'>) {
  const ref = useRef<HTMLPreElement>(null);
  const t = useMessages();

  return (
    <figure className="not-prose docs-source-code docs-code-card">
      <CopyButton
        value={() => ref.current?.textContent ?? ''}
        label={t.actions.copyCode}
        isIconOnly
        className="docs-code-copy"
        action="copy-code"
      />
      {/* biome-ignore lint/a11y/useSemanticElements: Preserve preformatted code semantics on the named scroll region. */}
      <pre
        ref={ref}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to focus this scroll region to reach long lines.
        tabIndex={0}
        role="region"
        aria-label={t.actions.codeExample}
        className={cn('max-h-[600px] overflow-auto', className)}
        {...props}
      >
        {children}
      </pre>
    </figure>
  );
}
