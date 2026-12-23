import type { Offer } from '../lib/offer.ts';
import { PUBLIC_SITE_ORIGIN } from '../lib/site-origin.ts';
import { type Locale, localizePath } from './config.ts';
import { proMessages } from './messages/pro.ts';

/** The pages that tell search engines what is sold and for how much. */
export const productPaths = ['/pro', '/pricing'];

const context = 'https://schema.org';
/** Stripe writes them small, schema.org large. */
const currencyCode: Record<string, string> = { usd: 'USD' };
const closed = `${context}/OutOfStock`;
const open = `${context}/InStock`;

/**
 * The paid product as search engines read it. It says "not on sale" in the
 * file: the Worker changes that while the checkout switch is on.
 */
export function productData(offer: Offer, locale: Locale) {
  const url = PUBLIC_SITE_ORIGIN + localizePath(locale, '/pro');
  const picture = locale === 'zh-CN' ? 'zh' : 'en';
  return {
    '@context': context,
    '@type': 'Product',
    '@id': `${PUBLIC_SITE_ORIGIN}/pro#product`,
    name: offer.name,
    description: proMessages[locale].metaDescription.replace(
      '{price}',
      `$${offer.cents / 100}`
    ),
    url,
    image: `${PUBLIC_SITE_ORIGIN}/pro/hero-${picture}-light.webp`,
    sku: offer.product,
    brand: { '@type': 'Brand', name: 'HeroUI Editor' },
    offers: {
      '@type': 'Offer',
      url,
      price: (offer.cents / 100).toFixed(2),
      priceCurrency: currencyCode[offer.currency],
      availability: closed,
    },
  };
}

/** The element for the end of a page. `<` in copy would close it early. */
export function productScript(offer: Offer, locale: Locale): string {
  const json = JSON.stringify(productData(offer, locale));
  return `<script type="application/ld+json" data-product>${json.replaceAll('<', '\\u003c')}</script>`;
}

export const productOnSale = (json: string) => json.replace(closed, open);
