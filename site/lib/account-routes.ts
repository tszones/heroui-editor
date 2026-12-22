import { stripLocale } from '../i18n/config.ts';

/** Pages where a visitor signs in, approves access or manages an account. */
export const accountRoutes = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/confirm-email',
  '/account',
  '/purchases',
  '/buy',
  '/cli',
  '/admin',
] as const;

/** Custom themes stay off these pages: their wording must not be restyled. */
export function isAccountPath(pathname: string) {
  const path = stripLocale(pathname).path.replace(/\/+$/, '');
  return accountRoutes.some((route) => route === path);
}
