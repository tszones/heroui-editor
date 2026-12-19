import { type Locale, localizePath } from '../i18n/config.ts';

export type CheckoutOutcome =
  | { kind: 'redirect'; url: string }
  | { kind: 'disabled' }
  | { kind: 'error' };

type CheckoutOptions = {
  locale: Locale;
  returnPath: string;
  attempt?: string;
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
      body: JSON.stringify({ attempt: options.attempt ?? crypto.randomUUID() }),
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
  if (response.status === 401) {
    const login = localizePath(options.locale, '/login');
    return {
      kind: 'redirect',
      url: `${login}?next=${encodeURIComponent(options.returnPath)}`,
    };
  }
  if (response.status === 409)
    return {
      kind: 'redirect',
      url: localizePath(options.locale, '/purchases'),
    };
  if (response.ok) {
    try {
      const body = (await response.json()) as { url?: unknown };
      if (typeof body.url === 'string' && body.url)
        return { kind: 'redirect', url: body.url };
    } catch {
      // Malformed success bodies fall through to the generic error toast.
    }
  }
  return { kind: 'error' };
}
