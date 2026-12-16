import { buttonVariants } from '@heroui/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';

export function NotFoundPage() {
  return (
    <div className="site-container flex min-h-[65vh] flex-col items-start justify-center gap-5 py-20">
      <title>Page not found — HeroUI Editor</title>
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">
        This page could not be found.
      </h1>
      <p className="max-w-md text-base leading-7 text-muted">
        Head back home, or find what you need in the documentation.
      </p>
      <div className="mt-2 flex gap-3">
        <Link href="/docs/introduction" className={buttonVariants({})}>
          Documentation <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link href="/" className={buttonVariants({ variant: 'secondary' })}>
          Home
        </Link>
      </div>
    </div>
  );
}
