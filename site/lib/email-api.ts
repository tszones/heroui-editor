import { type Locale, localizePath } from '../i18n/config.ts';

export type EmailExportInput = {
  subject: string;
  preheader: string;
  markdown: string;
};

export type EmailExportOutcome =
  | { kind: 'ok'; html: string; text: string }
  | { kind: 'redirect'; url: string }
  | { kind: 'purchase_required' }
  | { kind: 'invalid' }
  | { kind: 'error' };

type EmailExportOptions = {
  input: EmailExportInput;
  locale: Locale;
  returnPath: string;
  fetcher?: typeof fetch;
};

async function errorCode(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { code?: unknown };
    return typeof body.code === 'string' ? body.code : null;
  } catch {
    return null;
  }
}

/** Same-origin export; maps server status codes to UI outcomes. */
export async function exportEmailDocument(
  options: EmailExportOptions
): Promise<EmailExportOutcome> {
  const fetcher = options.fetcher ?? fetch;
  let response: Response;
  try {
    response = await fetcher('/api/email/export', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(options.input),
    });
  } catch {
    return { kind: 'error' };
  }
  if (response.status === 401) {
    const login = localizePath(options.locale, '/login');
    return {
      kind: 'redirect',
      url: `${login}?next=${encodeURIComponent(options.returnPath)}`,
    };
  }
  if (response.status === 403) {
    return (await errorCode(response)) === 'purchase_required'
      ? { kind: 'purchase_required' }
      : { kind: 'error' };
  }
  if (response.status === 400) return { kind: 'invalid' };
  if (!response.ok) return { kind: 'error' };
  try {
    const body = (await response.json()) as {
      html?: unknown;
      text?: unknown;
    };
    if (typeof body.html === 'string' && typeof body.text === 'string') {
      return { kind: 'ok', html: body.html, text: body.text };
    }
  } catch {
    // Malformed success bodies become a generic export error.
  }
  return { kind: 'error' };
}
