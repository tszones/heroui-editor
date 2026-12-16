/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */

import { CircleCheck, CircleX, Lightbulb, TriangleAlert } from 'lucide-react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';

type CalloutKind = 'info' | 'warning' | 'success' | 'error' | 'idea';
const icons = {
  warning: TriangleAlert,
  success: CircleCheck,
  error: CircleX,
  idea: Lightbulb,
};

export function Callout({
  children,
  className,
  icon,
  title,
  type = 'info',
  ...props
}: Omit<ComponentPropsWithoutRef<'aside'>, 'title'> & {
  type?: CalloutKind | 'warn';
  title?: ReactNode;
  icon?: ReactNode;
}) {
  const kind = type === 'warn' ? 'warning' : type;
  const Icon = kind === 'info' ? null : icons[kind];
  const resolvedIcon = icon ?? (Icon ? <Icon className="size-4" /> : null);

  return (
    <aside
      {...props}
      data-callout={kind}
      className={cn('docs-callout', className)}
    >
      {resolvedIcon ? (
        <span aria-hidden="true" className="docs-callout-icon">
          {resolvedIcon}
        </span>
      ) : null}
      <div className="docs-callout-content">
        {title ? <p className="docs-callout-title">{title}</p> : null}
        {children}
      </div>
    </aside>
  );
}
