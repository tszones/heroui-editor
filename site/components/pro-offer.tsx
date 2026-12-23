import { buttonVariants } from '@heroui/react';
import { Check } from 'lucide-react';
import { type Locale, localizePath } from '../i18n/config.ts';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import type { Offer } from '../lib/offer.ts';
import { PurchaseButton } from './purchase-button.tsx';

/** The price as the visitor reads it, for example `$29`. */
function priceLabel(locale: Locale, offer: Offer) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: offer.currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: offer.cents % 100 ? 2 : 0,
  }).format(offer.cents / 100);
}

/** The paid page editor. The pricing page shows it while an offer is on sale. */
export function ProOffer({ offer }: { offer: Offer }) {
  const { locale, t } = useI18n();
  const { pro } = t.pricing;
  const price = priceLabel(locale, offer);
  const picture = `/pro/page-${locale === 'en' ? 'en' : 'zh'}`;
  return (
    <section aria-labelledby="pro-title">
      <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-8">
        <div className="max-w-xl">
          <h1
            id="pro-title"
            className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl"
          >
            {offer.name}
          </h1>
          <p className="mt-5 text-lg leading-8 text-muted">{pro.body}</p>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted">
            {formatMessage(pro.tierNote, { price })}
          </p>
        </div>
        <div>
          <p className="flex items-baseline gap-2">
            <span className="text-5xl font-semibold tracking-tight">
              {price}
            </span>
            <span className="text-muted">{pro.once}</span>
          </p>
          {/* The checkout notice comes and goes, and must not move the page. */}
          <div className="relative mt-5 flex flex-wrap items-start gap-3 [&_p]:absolute [&_p]:top-full [&_p]:left-0 [&_p]:w-max [&_p]:max-w-full">
            <PurchaseButton label={pro.buy} size="lg" />
            {/* A full load: the trial is its own app, not a page of this one. */}
            <a
              href={localizePath(locale, '/try')}
              className={buttonVariants({ size: 'lg', variant: 'secondary' })}
            >
              {pro.trial}
            </a>
          </div>
        </div>
      </div>
      <a
        href={localizePath(locale, '/try')}
        className="mt-10 block overflow-hidden rounded-2xl border border-separator"
      >
        {(['light', 'dark'] as const).map((mode) => (
          <picture key={mode}>
            {/* Phones crop the image to 4:5; this file is that crop, so the
                picture on screen is the same and the download is smaller. */}
            <source
              media="(width < 40rem)"
              srcSet={`${picture}-${mode}-phone.webp`}
            />
            <img
              src={`${picture}-${mode}.webp`}
              alt={pro.picture}
              width={2560}
              height={1600}
              decoding="async"
              loading={mode === 'light' ? 'eager' : 'lazy'}
              className={`w-full max-sm:aspect-[4/5] max-sm:object-cover max-sm:object-[48%_top] ${mode === 'light' ? 'dark:hidden' : 'hidden dark:block'}`}
            />
          </picture>
        ))}
      </a>
      <ul className="mt-10 grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {pro.included.map((item) => (
          <li key={item} className="flex gap-3 leading-7">
            <Check
              aria-hidden="true"
              className="mt-1.5 size-4 shrink-0 text-(--accent-text)"
            />
            {item}
          </li>
        ))}
      </ul>
      {/* A full load, so the browser itself goes to the table. */}
      <a
        href={`${localizePath(locale, '/pro')}#pro-compare`}
        className="mt-8 inline-block underline underline-offset-4"
      >
        {pro.compare}
      </a>
    </section>
  );
}
