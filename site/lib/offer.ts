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

/** The page editor. Sales open when `offerOnSale` names it. */
export const pageOffer = {
  product: 'heroui-editor-pro',
  name: 'HeroUI Editor Pro',
  version: '1.0.2',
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
 * The one product checkout sells. Null closes sales in code: the ERP switch
 * can only pause what is named here, never bring a retired product back.
 */
export const offerOnSale: Offer | null = pageOffer;

export type Account = { id: string };
