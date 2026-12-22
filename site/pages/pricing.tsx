import { buttonVariants } from '@heroui/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { PurchaseButton } from '../components/purchase-button.tsx';
import {
  type LocalizedBlockEntry,
  localizedBlocks,
} from '../i18n/localized-catalog.ts';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { proPrice } from '../lib/block-catalog.ts';

function BlockList({ entries }: { entries: readonly LocalizedBlockEntry[] }) {
  return (
    <ul className="divide-y divide-separator text-sm">
      {entries.map((entry) => (
        <li key={entry.id}>
          <Link href={'/blocks/' + entry.id} className="group block py-4">
            <span className="flex items-center justify-between gap-3 font-medium group-hover:underline">
              {entry.title}
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function CorePlan() {
  const { locale, t } = useI18n();
  const freeBlocks = localizedBlocks(locale).filter(
    (entry) => entry.access === 'free'
  );
  return (
    <section className="flex min-w-0 flex-col gap-4 border-t border-separator pt-5">
      <h2 className="text-lg font-semibold">{t.pricing.core.name}</h2>
      <p className="text-4xl font-semibold tracking-tight">
        {t.pricing.core.price}
      </p>
      <p className="text-sm leading-6 text-muted">{t.pricing.core.body}</p>
      <BlockList entries={freeBlocks} />
      <div className="mt-2">
        <Link
          href="/docs/source-registry"
          className={buttonVariants({ variant: 'secondary' })}
        >
          {t.pricing.core.cta}
        </Link>
      </div>
    </section>
  );
}

function ProPlan() {
  const { locale, t } = useI18n();
  const proPreviews = localizedBlocks(locale).filter(
    (entry) => entry.access === 'preview'
  );
  return (
    <section className="flex min-w-0 flex-col gap-4 border-t border-separator pt-5">
      <h2 className="text-lg font-semibold">{t.pricing.pro.name}</h2>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-4xl font-semibold tracking-tight">
          {proPrice}
        </span>
        <span className="text-sm text-muted">{t.pricing.pro.priceNote}</span>
      </p>
      <p className="text-sm leading-6 text-muted">{t.pricing.pro.body}</p>
      <BlockList entries={proPreviews} />
      <div className="mt-2 flex flex-wrap items-start gap-3">
        <PurchaseButton />
        <Link
          href={'/blocks/' + proPreviews[0].id}
          className={buttonVariants({ variant: 'secondary' })}
        >
          {t.pricing.pro.cta}
        </Link>
      </div>
    </section>
  );
}

export function PricingPage() {
  const { t } = useI18n();
  return (
    <div className="pricing-page site-container py-10 sm:py-14">
      <Seo
        title={t.pricing.pageTitle}
        description={t.pricing.metaDescription}
      />
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        {t.pricing.title}
      </h1>
      <div className="my-10 grid items-start gap-x-8 gap-y-10 md:grid-cols-2">
        <CorePlan />
        <ProPlan />
      </div>
      <section className="max-w-3xl space-y-3 text-sm leading-6 text-muted">
        <h2 className="text-lg font-semibold text-foreground">
          {t.pricing.license.title}
        </h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[8rem_1fr]">
          <dt className="font-medium text-foreground">
            {t.pricing.license.whoPays}
          </dt>
          <dd>{t.pricing.license.whoPaysBody}</dd>
          <dt className="font-medium text-foreground">
            {t.pricing.license.commercialUse}
          </dt>
          <dd>{t.pricing.license.commercialUseBody}</dd>
          <dt className="font-medium text-foreground">
            {t.pricing.license.updates}
          </dt>
          <dd>{t.pricing.license.updatesBody}</dd>
          <dt className="font-medium text-foreground">
            {t.pricing.license.support}
          </dt>
          <dd>
            <a
              href={`mailto:${t.pricing.license.supportEmail}`}
              className="text-(--accent-text) underline underline-offset-4"
            >
              {t.pricing.license.supportEmail}
            </a>
          </dd>
        </dl>
      </section>
    </div>
  );
}
