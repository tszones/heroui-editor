import { buttonVariants } from '@heroui/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { DemoFilm } from '../components/demo-film.tsx';
import { CommandLine } from '../components/command-line.tsx';
import { InlineText } from '../components/inline-text.tsx';
import { ProOffer } from '../components/pro-offer.tsx';
import { formatMessage, useMessages } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { type Offer, offerOnSale } from '../lib/offer.ts';
import './pricing.css';
import '../route-utilities/pricing.css';

const supportEmail = 'support@tszones.com';

function Included() {
  const { pricing } = useMessages();
  return (
    <section aria-labelledby="included-title">
      <h2 id="included-title" className="text-lg font-semibold">
        {pricing.includedTitle}
      </h2>
      <ul className="mt-3 divide-y divide-separator border-y border-separator">
        {pricing.included.map(({ title, body, href }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex items-center justify-between gap-6 py-5"
            >
              <span>
                <span className="block font-medium group-hover:underline group-hover:underline-offset-4">
                  {title}
                </span>
                <span className="mt-1 block text-sm leading-6 text-muted">
                  {body}
                </span>
              </span>
              <ArrowRight
                className="size-4 shrink-0 text-muted"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PricingPage({ offer = offerOnSale }: { offer?: Offer | null }) {
  const { pricing } = useMessages();
  return (
    <div className="pricing-page site-container py-12 sm:py-20">
      <Seo
        title={offer ? pricing.pro.pageTitle : pricing.pageTitle}
        description={
          offer ? pricing.pro.metaDescription : pricing.metaDescription
        }
      />
      {offer ? <ProOffer offer={offer} /> : null}
      {/* The demo comes after the price and its actions, never in front of them. */}
      {offer ? <DemoFilm variant="pricing" /> : null}
      <div
        className={
          (offer ? 'mt-24 border-t border-separator pt-16 ' : '') +
          'grid gap-x-16 gap-y-14 lg:grid-cols-2'
        }
      >
        <div>
          {offer ? (
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {pricing.pro.freeTitle}
            </h2>
          ) : (
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              {pricing.title}
            </h1>
          )}
          <p className="mt-5 max-w-md text-lg leading-8 text-muted">
            {pricing.body}
          </p>
          <CommandLine
            className="mt-8 max-w-md"
            command="bun add heroui-editor"
          />
          <Link
            href="/docs/quick-start"
            className={`${buttonVariants({ size: 'lg', variant: offer ? 'secondary' : 'primary' })} mt-4`}
          >
            {pricing.cta}
          </Link>
          <p className="mt-8 text-sm leading-6 text-muted">
            <InlineText
              text={formatMessage(pricing.support, {
                email: `[${supportEmail}](mailto:${supportEmail})`,
              })}
              linkClassName="text-foreground underline underline-offset-4"
            />
          </p>
        </div>
        <Included />
      </div>
      {offer ? null : <DemoFilm variant="pricing" />}
    </div>
  );
}
