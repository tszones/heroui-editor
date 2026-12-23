/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../THIRD_PARTY_NOTICES.md.
 */
import type { ComponentPropsWithoutRef } from 'react';

import { Link } from 'wouter';
import { CodeTokens } from './code-tokens.tsx';
import { Callout } from './docs/callout.tsx';

export function MdxLink({
  href = '',
  children,
  ...props
}: ComponentPropsWithoutRef<'a'>) {
  const isInternal =
    href.startsWith('/') &&
    !href.startsWith('//') &&
    !/\.(md|txt|json|docx)(?:[?#]|$)/.test(href);

  if (isInternal) {
    return (
      <Link href={href} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <a
      href={href}
      target={/^https?:/.test(href) ? '_blank' : undefined}
      rel={/^https?:/.test(href) ? 'noreferrer' : undefined}
      {...props}
    >
      {children}
    </a>
  );
}

/** Pictures of running projects. They all have the same shape. */
function MdxImage({ alt, ...props }: ComponentPropsWithoutRef<'img'>) {
  return (
    <img
      alt={alt}
      width={960}
      height={600}
      decoding="async"
      className="my-6 h-auto w-full rounded-2xl border border-separator"
      {...props}
    />
  );
}

export const mdxComponents = {
  a: MdxLink,
  img: MdxImage,
  CodeTokens,
  Callout,
};
