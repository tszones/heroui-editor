import { type Offer, offerOnSale, pageOffer } from './offer.ts';

/**
 * The offer the product page sells. Without a sale the page does not exist,
 * except on a developer's own machine.
 */
export const proOffer: Offer | null =
  offerOnSale ?? (import.meta.env?.DEV ? pageOffer : null);
