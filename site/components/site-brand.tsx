import { Link } from 'wouter';
import { cn } from '../lib/cn.ts';

export function SiteBrand({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="HeroUI Editor home"
      className={cn(
        'inline-flex shrink-0 items-center gap-2.5 rounded-md text-[15px] tracking-tight outline-offset-4',
        className
      )}
    >
      <img src="/icon.png" width="30" height="30" alt="" className="size-7" />
      <span className="font-semibold">
        HeroUI <span className="font-normal text-muted">Editor</span>
      </span>
    </Link>
  );
}
