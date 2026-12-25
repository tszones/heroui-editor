export type Offer = {
  product: string;
  name: string;
  version: string;
  terms: string;
  cents: number;
  currency: string;
};

/** Retired 2026-12-22. Its orders still download, renew and refund. */
export const offer = {
  product: 'heroui-editor-blocks-pro',
  name: 'HeroUI Editor Blocks Pro',
  version: '0.3.0',
  terms: 'blocks-pro-commercial-1',
  cents: 2900,
  currency: 'usd',
} as const satisfies Offer;

/** The page editor. Listing it keeps the product page and manual available. */
export const pageOffer = {
  product: 'heroui-editor-pro',
  name: 'HeroUI Editor Pro',
  version: '1.2.0',
  terms: 'heroui-editor-pro-commercial-1',
  cents: 2900,
  currency: 'usd',
} as const satisfies Offer;

/** Every product ever sold, so late Stripe events still reach their orders. */
export const soldOffers: readonly Offer[] = [offer, pageOffer];

/** The product an order bought. Terms never repeat between products. */
export function offerOf(order: { terms: string }): Offer | undefined {
  return soldOffers.find(({ terms }) => terms === order.terms);
}

/**
 * The product listed for sale. Checkout also requires an approved release
 * and an open ERP switch. Null removes the listing and closes sales.
 */
export const offerOnSale: Offer | null = pageOffer;

export type Account = { id: string };
