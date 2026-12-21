import { type Locale, localizePath } from '../i18n/config.ts';
import { safeAvatarUrl } from './avatar-url.ts';

export const ADMIN_STATS_PATH = '/api/admin/stats?include=users';

export type AdminLatestPurchase = {
  cents: number;
  currency: string;
  /** Unix epoch milliseconds. */
  createdAt: number;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  provider: 'github' | 'email';
  /** Unix epoch milliseconds. */
  createdAt: number;
  emailVerified: boolean;
  paid: boolean;
  paidOrderCount: number;
  latestPurchase: AdminLatestPurchase | null;
  isAdmin: boolean;
};

export type AdminUserList = {
  total: number;
  paidTotal: number;
  users: AdminUser[];
};

export type RegistrationDay = {
  date: string;
  count: number;
};

export type RegistrationStats = {
  timezone: string;
  total: number;
  days: RegistrationDay[];
};

export type AdminStatsOutcome =
  | { kind: 'ok'; stats: RegistrationStats; userList: AdminUserList }
  | { kind: 'redirect'; url: string }
  | { kind: 'forbidden' }
  | { kind: 'error' };

type AdminFetcher = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>;

type AdminStatsOptions = {
  locale: Locale;
  returnPath: string;
  fetcher?: AdminFetcher;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseStats(value: unknown): RegistrationStats | null {
  if (
    !isRecord(value) ||
    typeof value.timezone !== 'string' ||
    typeof value.total !== 'number' ||
    !Array.isArray(value.days)
  )
    return null;
  const days: RegistrationDay[] = [];
  for (const item of value.days) {
    if (
      !isRecord(item) ||
      typeof item.date !== 'string' ||
      typeof item.count !== 'number'
    )
      return null;
    days.push({ date: item.date, count: item.count });
  }
  return { timezone: value.timezone, total: value.total, days };
}

function parseCount(value: unknown) {
  return Number.isSafeInteger(value) && Number(value) >= 0
    ? Number(value)
    : null;
}

function parseLatestPurchase(value: unknown): AdminLatestPurchase | null {
  if (value === null || !isRecord(value)) return null;
  if (
    !Number.isSafeInteger(value.cents) ||
    Number(value.cents) < 0 ||
    typeof value.currency !== 'string' ||
    !/^[A-Za-z]{3}$/.test(value.currency) ||
    typeof value.createdAt !== 'number' ||
    !Number.isFinite(value.createdAt)
  )
    return null;
  return {
    cents: Number(value.cents),
    currency: value.currency.toLowerCase(),
    createdAt: value.createdAt,
  };
}

function parseUser(item: unknown): AdminUser | null {
  if (
    !isRecord(item) ||
    typeof item.id !== 'string' ||
    typeof item.name !== 'string' ||
    typeof item.email !== 'string' ||
    (item.image !== null && typeof item.image !== 'string') ||
    (item.provider !== 'github' && item.provider !== 'email') ||
    typeof item.createdAt !== 'number' ||
    !Number.isFinite(new Date(item.createdAt).getTime()) ||
    typeof item.emailVerified !== 'boolean' ||
    typeof item.paid !== 'boolean' ||
    typeof item.isAdmin !== 'boolean'
  )
    return null;
  const paidOrderCount = parseCount(item.paidOrderCount);
  if (paidOrderCount === null) return null;
  const latestPurchase =
    item.latestPurchase === null
      ? null
      : parseLatestPurchase(item.latestPurchase);
  if (item.latestPurchase !== null && !latestPurchase) return null;
  if (paidOrderCount === 0 && latestPurchase) return null;
  return {
    id: item.id,
    name: item.name,
    email: item.email,
    image: safeAvatarUrl(item.image),
    provider: item.provider,
    createdAt: item.createdAt,
    emailVerified: item.emailVerified,
    paid: item.paid,
    paidOrderCount,
    latestPurchase,
    isAdmin: item.isAdmin,
  };
}

function parseUserList(value: unknown): AdminUserList | null {
  if (
    !isRecord(value) ||
    !Array.isArray(value.users) ||
    value.users.length > 100
  )
    return null;
  const total = parseCount(value.total);
  const paidTotal = parseCount(value.paidTotal);
  if (total === null || paidTotal === null || paidTotal > total) return null;
  const users: AdminUser[] = [];
  for (const item of value.users) {
    const user = parseUser(item);
    if (!user) return null;
    users.push(user);
  }
  return { total, paidTotal, users };
}

/** One same-origin request and one server auth check for both admin sections. */
export async function fetchAdminStats(
  options: AdminStatsOptions
): Promise<AdminStatsOutcome> {
  const fetcher = options.fetcher ?? fetch;
  let response: Response;
  try {
    response = await fetcher(ADMIN_STATS_PATH, {
      method: 'GET',
      credentials: 'include',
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
  if (response.status === 403) return { kind: 'forbidden' };
  if (!response.ok) return { kind: 'error' };
  try {
    const body: unknown = await response.json();
    const stats = parseStats(body);
    const userList = isRecord(body) ? parseUserList(body.userList) : null;
    return stats && userList
      ? { kind: 'ok', stats, userList }
      : { kind: 'error' };
  } catch {
    return { kind: 'error' };
  }
}
