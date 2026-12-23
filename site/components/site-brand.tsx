import { Link } from 'wouter';
import { useMessages } from '../i18n/provider.tsx';
import { cn } from '../lib/cn.ts';

export function SiteBrand({ className }: { className?: string }) {
  const t = useMessages();
  return (
    <Link
      href="/"
      aria-label={t.brand.homeLabel}
      className={cn(
        'inline-flex shrink-0 items-center gap-2.5 rounded-md text-base tracking-tight outline-offset-4',
        className
      )}
    >
      <img
        src="/icon-72.png"
        srcSet="/favicon-32.png 1x, /icon-72.png 2x"
        // The page text should not wait for the logo.
        loading="lazy"
        width="30"
        height="30"
        alt=""
        className="size-7 rounded-md"
      />
      <span className="font-semibold">
        HeroUI <span className="font-normal text-muted">Editor</span>
      </span>
    </Link>
  );
}
