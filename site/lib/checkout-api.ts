import { type Locale, localizePath } from '../i18n/config.ts';
import { countVisit } from './visits.ts';

export type CheckoutOutcome =
  | { kind: 'redirect'; url: string }
  | { kind: 'disabled' }
  | { kind: 'error' };

type CheckoutOptions = {
  locale: Locale;
  /** The page with the button. Leaving the payment page leads back to it. */
  returnPath: string;
  fetcher?: typeof fetch;
};

/** Same-origin Checkout creation; response codes map to UI outcomes. */
export async function startCheckout(
  options: CheckoutOptions
): Promise<CheckoutOutcome> {
  const fetcher = options.fetcher ?? fetch;
  let response: Response;
  try {
    response = await fetcher('/api/checkout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ returnPath: options.returnPath }),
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
  // Both pages lead back to the page with the purchase button.
  const detour = (path: string): CheckoutOutcome => ({
    kind: 'redirect',
    url: `${localizePath(options.locale, path)}?next=${encodeURIComponent(options.returnPath)}`,
  });
  if (response.status === 401) return detour('/login');
  if (response.status === 403) {
    const body = (await response.json().catch(() => null)) as {
      code?: unknown;
    } | null;
    return body?.code === 'email_unconfirmed'
      ? detour('/confirm-email')
      : { kind: 'error' };
  }
  if (response.status === 409) {
    const { code } = (await response.json().catch(() => ({}))) as {
      code?: unknown;
    };
    const notice = code === 'order_owned' || code === 'order_confirming';
    return {
      kind: 'redirect',
      url:
        localizePath(options.locale, '/purchases') +
        (notice ? `?notice=${code.slice('order_'.length)}` : ''),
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
