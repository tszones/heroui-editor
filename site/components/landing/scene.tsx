import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { cn } from '../../lib/cn.ts';
import type { StageControls } from './stage.ts';
import { StageToggle } from './stage-toggle.tsx';

/** One product picture: a sheet of paper, one label linking to the live example. */
export function Scene({
  stage,
  label,
  href,
  className,
  children,
}: {
  stage: StageControls;
  label: string;
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article ref={stage.ref} className={cn('scene', className)}>
      <div className="scene-stage">{children}</div>
      <div className="scene-foot">
        <Link href={href} className="scene-link">
          {label}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
        <StageToggle stage={stage} />
      </div>
    </article>
  );
}
