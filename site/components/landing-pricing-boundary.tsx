import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { useMessages } from '../i18n/provider.tsx';

export function PricingBoundarySection() {
  const t = useMessages();
  return (
    <section
      id="open-source"
      className="landing-section border-t border-separator py-16 sm:py-24"
      aria-labelledby="open-source-title"
    >
      <div className="max-w-2xl">
        <h2
          id="open-source-title"
          className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
        >
          {t.pricingBoundary.title}
        </h2>
        <p className="mt-4 text-base leading-7 text-muted">
          {t.pricingBoundary.body}
        </p>
      </div>
      <div className="mt-10 grid gap-x-8 gap-y-7 md:grid-cols-2">
        <div className="border-t border-separator pt-5">
          <h3 className="text-lg font-semibold">
            {t.pricingBoundary.coreName}
          </h3>
          <p className="mt-2 text-3xl font-semibold tracking-tight">
            {t.pricingBoundary.free}
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">
            {t.pricingBoundary.coreBody}
          </p>
        </div>
        <div className="border-t border-separator pt-5">
          <h3 className="text-lg font-semibold">{t.pricingBoundary.proName}</h3>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-3xl font-semibold tracking-tight">
              {t.pricingBoundary.proPrice}
            </span>
            <span className="text-sm text-muted">
              {t.pricingBoundary.proPriceNote}
            </span>
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">
            {t.pricingBoundary.proBody}
          </p>
        </div>
      </div>
      <Link
        href="/pricing"
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline hover:underline-offset-4"
      >
        {t.pricingBoundary.linkLabel}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
