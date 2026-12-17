import { buttonVariants } from '@heroui/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { useMessages } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';

export function NotFoundPage() {
  const t = useMessages();
  return (
    <div className="site-container flex min-h-[65vh] flex-col items-start justify-center gap-5 py-20">
      <Seo title={t.notFound.title} description={t.notFound.body} noindex />
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">
        {t.notFound.heading}
      </h1>
      <p className="max-w-md text-base leading-7 text-muted">
        {t.notFound.body}
      </p>
      <div className="mt-2 flex gap-3">
        <Link href="/docs/introduction" className={buttonVariants({})}>
          {t.notFound.docs} <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link href="/" className={buttonVariants({ variant: 'secondary' })}>
          {t.notFound.home}
        </Link>
      </div>
    </div>
  );
}
