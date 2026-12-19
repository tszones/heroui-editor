import { type Locale, localizePath } from '../i18n/config.ts';

export const ADMIN_STATS_PATH = '/api/admin/stats';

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
  | { kind: 'ok'; stats: RegistrationStats }
  | { kind: 'redirect'; url: string }
  | { kind: 'forbidden' }
  | { kind: 'error' };

type AdminStatsOptions = {
  locale: Locale;
  returnPath: string;
  fetcher?: typeof fetch;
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

/** Same-origin admin stats; maps server status codes to UI outcomes. */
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
    return stats ? { kind: 'ok', stats } : { kind: 'error' };
  } catch {
    return { kind: 'error' };
  }
}
