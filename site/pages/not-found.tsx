import { buttonVariants } from '@heroui/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { SiteHeader } from '../components/site-header.tsx';
import { useMessages } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import '../route-utilities/not-found.css';

export function NotFoundPage({ standalone = false }: { standalone?: boolean } = {}) {
  const t = useMessages();
  return (
    <>
    {standalone && <SiteHeader />}
    <div className="site-container flex min-h-[65vh] flex-col items-start justify-center gap-5 py-20">
      <Seo title={t.notFound.title} description={t.notFound.body} noindex />
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">
        {t.notFound.heading}
      </h1>
      <div className="mt-2 flex gap-3">
        <Link href="/docs/introduction" className={buttonVariants({})}>
          {t.notFound.docs} <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link href="/" className={buttonVariants({ variant: 'secondary' })}>
          {t.notFound.home}
        </Link>
      </div>
    </div>
    </>
  );
}
