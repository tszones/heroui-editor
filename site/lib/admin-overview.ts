import type { AdminUserList, RegistrationStats } from './admin-api.ts';

export const ADMIN_SECTIONS = ['overview', 'users', 'registrations'] as const;
export type AdminSection = (typeof ADMIN_SECTIONS)[number];

const DAY_MS = 24 * 60 * 60 * 1000;
const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

/** Asia/Shanghai calendar day, matching the admin stats window. */
export function shanghaiDay(ms: number) {
  return new Date(ms + SHANGHAI_OFFSET_MS).toISOString().slice(0, 10);
}

export function adminSectionFromHash(hash: string): AdminSection {
  const value = hash.startsWith('#') ? hash.slice(1) : hash;
  return (ADMIN_SECTIONS as readonly string[]).includes(value)
    ? (value as AdminSection)
    : 'overview';
}

export type AdminOverviewMetrics = {
  totalUsers: number;
  paidUsers: number;
  today: number;
  last7: number;
};

export function adminOverview(
  stats: RegistrationStats,
  userList: AdminUserList,
  nowMs: number
): AdminOverviewMetrics {
  const today = shanghaiDay(nowMs);
  const windowStart = shanghaiDay(nowMs - 6 * DAY_MS);
  let todayCount = 0;
  let last7 = 0;
  for (const day of stats.days) {
    if (day.date > today || day.date < windowStart) continue;
    last7 += day.count;
    if (day.date === today) todayCount = day.count;
  }
  return {
    totalUsers: userList.total,
    paidUsers: userList.paidTotal,
    today: todayCount,
    last7,
  };
}

export function formatAdminAmount(
  cents: number,
  currency: string,
  locale: string
) {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

export function formatShanghaiDateTime(ms: number, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(ms);
}
