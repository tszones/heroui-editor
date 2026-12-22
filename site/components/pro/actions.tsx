import { buttonVariants } from '@heroui/react';
import { localizePath } from '../../i18n/config.ts';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import type { Offer } from '../../lib/offer.ts';
import { PurchaseButton } from '../purchase-button.tsx';
import { useProMessages } from './messages.ts';

export function priceOf(offer: Offer, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: offer.currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: offer.cents % 100 ? 2 : 0,
  }).format(offer.cents / 100);
}

export function ProActions({ offer }: { offer: Offer }) {
  const { locale } = useI18n();
  const { hero } = useProMessages();
  const price = priceOf(offer, locale);
  return (
    <div className="pro-actions">
      <PurchaseButton label={formatMessage(hero.buy, { price })} size="lg" />
      {/* A full load: the trial is its own app, not a page of this one. */}
      <a
        href={localizePath(locale, '/try')}
        className={buttonVariants({ size: 'lg', variant: 'secondary' })}
      >
        {hero.trial}
      </a>
    </div>
  );
}
