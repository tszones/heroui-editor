/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import type { ComponentPropsWithoutRef } from 'react';
import { CopyButton } from '../copy-button.tsx';

export function MdxHeading({
  level,
  id,
  children,
  ...props
}: ComponentPropsWithoutRef<'h2'> & { level: 2 | 3 }) {
  const Tag = level === 2 ? 'h2' : 'h3';

  return (
    <Tag {...props} id={id} className="docs-mdx-heading group scroll-mt-28">
      {id ? (
        <a className="docs-heading-title" href={`#${id}`}>
          {children}
        </a>
      ) : (
        children
      )}
      {id ? (
        <CopyButton
          value={() => new URL(`#${id}`, window.location.href).href}
          label="Copy section link"
          isIconOnly
          className="docs-heading-copy"
        />
      ) : null}
    </Tag>
  );
}
