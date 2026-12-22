import type { Locale } from '../i18n/config.ts';
import { sessionFetch } from './session-fetch.ts';

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  image?: string | null;
  /** Set by the Worker from HEROUI_ADMIN_EMAILS. Missing means not an admin. */
  isAdmin?: boolean;
};

export type Purchase = {
  orderId: string;
  /** The product, as it was sold. */
  name?: string;
  version: string;
  terms: string;
  cents: number;
  /** What the buyer paid. Null while unpaid. */
  paidCents?: number | null;
  currency: string;
  status: string;
  createdAt: string;
};

export type AccountErrorCode =
  | 'invalidEmailOrPassword'
  | 'userAlreadyExists'
  | 'passwordTooShort'
  | 'invalidEmail'
  | 'githubNotConfigured'
  | 'githubUnavailable'
  | 'githubCancelled'
  | 'signInFailed'
  | 'tooManyAttempts'
  | 'signUpFailed'
  | 'sessionExpired'
  | 'purchasesLoadFailed'
  | 'downloadUnavailable'
  | 'downloadFailed';

export class AccountRequestError extends Error {
  code: AccountErrorCode;
  constructor(code: AccountErrorCode) {
    super(code);
    this.name = 'AccountRequestError';
    this.code = code;
  }
}

type Result = { ok: true } | { ok: false; error: AccountErrorCode };

const serverErrorCodes: Record<string, AccountErrorCode> = {
  INVALID_EMAIL_OR_PASSWORD: 'invalidEmailOrPassword',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'userAlreadyExists',
  USER_ALREADY_EXISTS: 'userAlreadyExists',
  PASSWORD_TOO_SHORT: 'passwordTooShort',
  INVALID_EMAIL: 'invalidEmail',
};

async function failureCode(
  response: Response,
  fallback: AccountErrorCode
): Promise<AccountErrorCode> {
  if (response.status === 429) return 'tooManyAttempts';
  try {
    const body = (await response.json()) as {
      code?: string;
      message?: string;
    };
    if (body.code && serverErrorCodes[body.code])
      return serverErrorCodes[body.code];
    if (body.message?.includes('Provider not found'))
      return 'githubNotConfigured';
    return fallback;
  } catch {
    return fallback;
  }
}

async function postJson(
  path: string,
  body: unknown,
  headers: Record<string, string> = {}
) {
  return sessionFetch(path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

export async function fetchSession(): Promise<SessionUser | null> {
  const response = await sessionFetch('/api/auth/get-session', {
    credentials: 'include',
  });
  if (!response.ok) throw new AccountRequestError('sessionExpired');
  const body = (await response.json()) as {
    user?: SessionUser;
  } | null;
  return body?.user ?? null;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<Result> {
  const response = await postJson('/api/auth/sign-in/email', {
    email,
    password,
  });
  if (response.ok) return { ok: true };
  return {
    ok: false,
    error: await failureCode(response, 'signInFailed'),
  };
}

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string,
  locale: Locale
): Promise<Result> {
  const response = await postJson(
    '/api/auth/sign-up/email',
    { name, email, password },
    // The language of the confirmation email.
    { 'x-site-locale': locale }
  );
  if (response.ok) return { ok: true };
  return {
    ok: false,
    error: await failureCode(response, 'signUpFailed'),
  };
}

export async function signOutAccount() {
  await postJson('/api/auth/sign-out', {});
}

/** What the login page says when GitHub sends somebody back without a session. */
export function returnedSignInError(search: string): AccountErrorCode | null {
  const reason = new URLSearchParams(search).get('error');
  if (!reason) return null;
  return reason === 'access_denied' ? 'githubCancelled' : 'signInFailed';
}

export async function startGithubSignIn(
  callbackURL: string,
  errorCallbackURL: string
): Promise<Result> {
  const response = await postJson('/api/auth/sign-in/social', {
    provider: 'github',
    callbackURL,
    errorCallbackURL,
  });
  if (!response.ok) {
    return {
      ok: false,
      error: await failureCode(response, 'githubUnavailable'),
    };
  }
  const body = (await response.json()) as { url?: string };
  if (!body.url) return { ok: false, error: 'githubUnavailable' };
  window.location.assign(body.url);
  return { ok: true };
}

export async function fetchPurchases(): Promise<Purchase[]> {
  const response = await sessionFetch('/api/purchases', {
    credentials: 'include',
  });
  if (response.status === 401) throw new AccountRequestError('sessionExpired');
  if (!response.ok) throw new AccountRequestError('purchasesLoadFailed');
  return (await response.json()) as Purchase[];
}

export async function requestTicket(orderId: string) {
  const response = await postJson(
    `/api/purchases/${encodeURIComponent(orderId)}/ticket`,
    {}
  );
  if (!response.ok) throw new AccountRequestError('downloadUnavailable');
  const body = (await response.json()) as { ticket: string };
  return body.ticket;
}

export async function downloadWithTicket(ticket: string) {
  const response = await sessionFetch('/api/download', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'text/plain' },
    body: ticket,
  });
  if (!response.ok) throw new AccountRequestError('downloadFailed');
  return response.blob();
}
