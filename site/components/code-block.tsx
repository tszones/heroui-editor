/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../THIRD_PARTY_NOTICES.md.
 */

import { ToggleButton } from '@heroui/react';
import { WrapText } from 'lucide-react';
import { type ComponentPropsWithoutRef, useRef } from 'react';
import { useMessages } from '../i18n/provider.tsx';
import { cn } from '../lib/cn.ts';
import { useCodeWrap } from '../lib/code-wrap.ts';

import { useLibrary } from '../ui/library.ts';
import { CopyButton } from './copy-button.tsx';

type CodeBlockProps = ComponentPropsWithoutRef<'pre'> & {
  /** Path shown above the code, for files a reader copies whole. */
  'data-file'?: string;
};

/** Preserve MDX's build-time Shiki markup and share the example source styling. */
export function CodeBlock({
  className,
  children,
  'data-file': file,
  ...props
}: CodeBlockProps) {
  const library = useLibrary();
  const ref = useRef<HTMLPreElement>(null);
  const t = useMessages();
  const copy = () => ref.current?.textContent ?? '';
  const [isWrapped, setWrapped] = useCodeWrap();

  return (
    <figure
      className="not-prose docs-source-code docs-code-card"
      data-file={file}
      data-wrap={((file || library === 'shadcn') && isWrapped) || undefined}
    >
      {file || library === 'shadcn' ? (
        <figcaption className="docs-code-file">
          <span>{library === 'shadcn' ? 'HeroUI ' : ''}{file ?? t.actions.codeExample}</span>
          <ToggleButton
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={t.actions.wrapCode}
            isSelected={isWrapped}
            onChange={setWrapped}
          >
            <WrapText className="size-3.5" />
          </ToggleButton>
          <CopyButton
            value={copy}
            label={t.actions.copyCode}
            isIconOnly
            action="copy-code"
          />
        </figcaption>
      ) : (
        <CopyButton
          value={copy}
          label={t.actions.copyCode}
          isIconOnly
          className="docs-code-copy"
          action="copy-code"
        />
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: Preserve preformatted code semantics on the named scroll region. */}
      <pre
        ref={ref}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to focus this scroll region to reach long lines.
        tabIndex={0}
        role="group"
        aria-label={file ?? t.actions.codeExample}
        className={cn('max-h-[600px] overflow-auto', className)}
        {...props}
      >
        {children}
      </pre>
    </figure>
  );
}
