import { buttonVariants } from '@heroui/react';
import { Link, useLocation } from 'wouter';
import { SiteBrand } from './site-brand.tsx';
import { ThemeToggle } from './theme-toggle.tsx';

const navigation = [
  { href: '/docs/introduction', label: 'Docs' },
  { href: '/examples', label: 'Examples' },
  { href: '/blocks', label: 'Blocks' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/docs/ai-tools', label: 'AI tools' },
];

export function SiteHeader() {
  const [location] = useLocation();
  return (
    <header className="sticky top-0 z-40 border-b border-separator bg-background/95 backdrop-blur">
      <div className="site-container flex h-16 items-center gap-2 max-sm:px-3 sm:h-18 sm:gap-6 lg:gap-8">
        <SiteBrand className="max-sm:[&>span]:hidden" />
        <nav
          aria-label="Main"
          className="ms-auto flex min-w-0 items-center gap-2 overflow-x-auto text-xs min-[360px]:gap-3 min-[360px]:text-sm sm:gap-6 lg:gap-7"
        >
          {navigation.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={
                location === href || location.startsWith(href + '/')
                  ? 'page'
                  : undefined
              }
              className="shrink-0 text-muted transition-colors hover:text-foreground aria-[current=page]:text-foreground last:max-lg:hidden"
            >
              {label}
            </Link>
          ))}
        </nav>
        <Link
          href="/docs/quick-start"
          className={`${buttonVariants({ size: 'sm' })} shrink-0`}
        >
          <span className="max-sm:hidden">Quick start</span>
          <span className="sm:hidden">Start</span>
        </Link>
        <div className="shrink-0 border-separator sm:border-s sm:ps-3">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
