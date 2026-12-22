import { type Locale, localizePath } from '../i18n/config.ts';
import { buyPath } from './buy-path.ts';
import { countVisit } from './visits.ts';

export type CheckoutOutcome =
  | { kind: 'redirect'; url: string }
  | { kind: 'disabled' }
  | { kind: 'error' };

type CheckoutOptions = {
  locale: Locale;
  /** The page with the button. Leaving the payment page leads back to it. */
  returnPath: string;
  /** The buyer came with a promotion code and gets a field for it. */
  code?: boolean;
  fetcher?: typeof fetch;
};

/** Same-origin Checkout creation; response codes map to UI outcomes. */
export async function startCheckout(
  options: CheckoutOptions
): Promise<CheckoutOutcome> {
  const { locale, returnPath, code = false, fetcher = fetch } = options;
  let response: Response;
  try {
    response = await fetcher('/api/checkout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ returnPath, code }),
    });
  } catch {
    return { kind: 'error' };
  }
  if (response.status === 503) {
    let body: { code?: unknown; error?: unknown } | null = null;
    try {
      body = (await response.json()) as { code?: unknown; error?: unknown };
    } catch {
      // Non-JSON upstream failures are generic errors, not the closed switch.
    }
    if (
      body?.code === 'checkout_disabled' ||
      body?.error === 'Checkout is not enabled'
    )
      return { kind: 'disabled' };
    return { kind: 'error' };
  }
  // Most buyers are new here. The page to sign in is one link away, and both
  // go on to the payment page.
  if (response.status === 401)
    return {
      kind: 'redirect',
      url: `${localizePath(locale, '/register')}?next=${encodeURIComponent(buyPath(returnPath, code))}`,
    };
  if (response.status === 409) {
    const { code: reason } = (await response.json().catch(() => ({}))) as {
      code?: unknown;
    };
    const notice = reason === 'order_owned' || reason === 'order_confirming';
    return {
      kind: 'redirect',
      url:
        localizePath(locale, '/purchases') +
        (notice ? `?notice=${reason.slice('order_'.length)}` : ''),
    };
  }
  if (response.ok) {
    try {
      const body = (await response.json()) as { url?: unknown };
      if (typeof body.url === 'string' && body.url) {
        // Only here: the other redirects lead to our own pages.
        countVisit('open-checkout');
        return { kind: 'redirect', url: body.url };
      }
    } catch {
      // Malformed success bodies fall through to the generic error toast.
    }
  }
  return { kind: 'error' };
}
