import type { Offer } from '../lib/offer.ts';
import { PUBLIC_SITE_ORIGIN } from '../lib/site-origin.ts';
import { type Locale, localizePath } from './config.ts';
import { proMessages } from './messages/pro.ts';
import { pricingMeta } from './pricing-meta.ts';

/** The pages that tell search engines what is sold and for how much. */
export type ProductPath = '/pro' | '/pricing';
export const productPaths: readonly ProductPath[] = ['/pro', '/pricing'];

const context = 'https://schema.org';
/** Stripe writes them small, schema.org large. */
const currencyCode: Record<string, string> = { usd: 'USD' };
const closed = `${context}/OutOfStock`;
const open = `${context}/InStock`;

/**
 * The paid product as search engines read it. It says "not on sale" in the
 * file: the Worker changes that while the checkout switch is on.
 */
export function productData(
  offer: Offer,
  locale: Locale,
  path: ProductPath = '/pro'
) {
  const url = PUBLIC_SITE_ORIGIN + localizePath(locale, path);
  const picture = locale === 'zh-CN' ? 'zh' : 'en';
  const price = (offer.cents / 100).toFixed(2);
  const priceCurrency = currencyCode[offer.currency];
  if (path === '/pricing') {
    return {
      '@context': context,
      '@type': 'Product',
      '@id': `${PUBLIC_SITE_ORIGIN}/pricing#product`,
      name: 'HeroUI Editor',
      alternateName: 'heroui-editor',
      description: pricingMeta[locale].proDescription,
      url,
      brand: { '@type': 'Brand', name: 'HeroUI Editor' },
      offers: [
        {
          '@type': 'Offer',
          name: 'heroui-editor (MIT)',
          price: '0',
          priceCurrency: 'USD',
          availability: open,
        },
        {
          '@type': 'Offer',
          name: offer.name,
          url,
          price,
          priceCurrency,
          availability: closed,
        },
      ],
    };
  }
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
      price,
      priceCurrency,
      availability: closed,
    },
  };
}

/** The element for the end of a page. `<` in copy would close it early. */
export function productScript(
  offer: Offer,
  locale: Locale,
  path: ProductPath = '/pro'
): string {
  const json = JSON.stringify(productData(offer, locale, path));
  return `<script type="application/ld+json" data-product>${json.replaceAll('<', '\\u003c')}</script>`;
}

export const productOnSale = (json: string) => json.replace(closed, open);
