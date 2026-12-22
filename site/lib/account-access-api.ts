import type { Locale } from '../i18n/config.ts';
import { sessionFetch } from './session-fetch.ts';

const errorCodes = {
  INVALID_EMAIL: 'invalidEmail',
  PASSWORD_TOO_LONG: 'passwordTooLong',
  PASSWORD_TOO_SHORT: 'passwordTooShort',
  already_confirmed: 'alreadyConfirmed',
  email_taken: 'emailTaken',
  invalid_email: 'invalidEmail',
  link_expired: 'linkExpired',
  link_invalid: 'linkInvalid',
  link_used: 'linkUsed',
  mail_limited: 'mailLimited',
  mail_recipient: 'mailRecipient',
  mail_unavailable: 'mailUnavailable',
  no_password: 'noPassword',
  other_account: 'otherAccount',
  rate_limited: 'tooManyAttempts',
  same_email: 'sameEmail',
  sign_in: 'signInFirst',
  wrong_password: 'wrongPassword',
} as const;

export type AccessError =
  | (typeof errorCodes)[keyof typeof errorCodes]
  | 'requestFailed';
export type AccessResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: AccessError };

export type AccountOverview = {
  email: string;
  confirmed: boolean;
  hasPassword: boolean;
  confirmationSent: boolean;
  change: { email: string; waitingFor: 'current' | 'new' } | null;
};
export type LinkPurpose = 'reset' | 'confirm' | 'change-from' | 'change-to';
export type LinkInfo =
  | { state: 'ready'; purpose: LinkPurpose; newEmail?: string }
  | { state: 'used' | 'expired' | 'invalid' };

async function accessRequest<T>(
  path: string,
  body?: Record<string, unknown>
): Promise<AccessResult<T>> {
  try {
    const response = await sessionFetch('/api/account' + path, {
      credentials: 'include',
      ...(body
        ? {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          }
        : {}),
    });
    const data = (await response.json()) as T & { code?: string };
    if (response.ok) return { ok: true, data };
    if (response.status === 401) return { ok: false, error: 'signInFirst' };
    const code = data.code ?? '';
    return {
      ok: false,
      error: Object.hasOwn(errorCodes, code)
        ? errorCodes[code as keyof typeof errorCodes]
        : 'requestFailed',
    };
  } catch {
    return { ok: false, error: 'requestFailed' };
  }
}

export const accountAccess = {
  overview: () => accessRequest<AccountOverview>(''),
  forgot: (email: string, locale: Locale) =>
    accessRequest('/forgot', { email, locale }),
  link: (token: string) => accessRequest<LinkInfo>('/link', { token }),
  reset: (token: string, password: string) =>
    accessRequest('/reset', { token, password }),
  confirm: (token: string, locale: Locale) =>
    accessRequest<{ purpose: LinkPurpose; sentTo?: string; email?: string }>(
      '/confirm',
      { token, locale }
    ),
  sendConfirmation: (locale: Locale, next?: string) =>
    accessRequest('/send-confirmation', { locale, next }),
  changeEmail: (email: string, locale: Locale) =>
    accessRequest<{ sent: 'current' | 'new' }>('/email', { email, locale }),
  changePassword: (currentPassword: string, newPassword: string) =>
    accessRequest('/password', { currentPassword, newPassword }),
  signOutAll: () => accessRequest('/sign-out-all', {}),
};
