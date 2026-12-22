import { expect, test } from 'bun:test';
import type {
  AdminUserList,
  RegistrationStats,
} from '../site/lib/admin-api.ts';
import {
  adminOverview,
  adminSectionFromHash,
  shanghaiDay,
} from '../site/lib/admin-overview.ts';

const stats: RegistrationStats = {
  timezone: 'Asia/Shanghai',
  total: 16,
  days: [
    { date: '2026-01-15', count: 2 },
    { date: '2026-01-14', count: 1 },
    { date: '2026-01-09', count: 4 },
    { date: '2026-01-08', count: 9 },
  ],
};
const userList: AdminUserList = { total: 40, paidTotal: 6, users: [] };

test('admin overview counts Shanghai today and the trailing 7 days', () => {
  const noon = Date.parse('2026-01-15T04:00:00.000Z');
  expect(shanghaiDay(noon)).toBe('2026-01-15');
  expect(adminOverview(stats, userList, noon)).toEqual({
    totalUsers: 40,
    paidUsers: 6,
    today: 2,
    last7: 7,
  });
  const nextMorning = Date.parse('2026-01-15T16:30:00.000Z');
  expect(shanghaiDay(nextMorning)).toBe('2026-01-16');
  expect(adminOverview(stats, userList, nextMorning).today).toBe(0);
});

test('unknown admin hashes stay on the overview', () => {
  expect(adminSectionFromHash('')).toBe('overview');
  expect(adminSectionFromHash('#users')).toBe('users');
  expect(adminSectionFromHash('#registrations')).toBe('registrations');
  expect(adminSectionFromHash('#billing')).toBe('overview');
});
