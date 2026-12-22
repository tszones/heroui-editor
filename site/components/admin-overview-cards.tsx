import { Card } from '@heroui/react';
import { useI18n } from '../i18n/provider.tsx';
import type { AdminUserList, RegistrationStats } from '../lib/admin-api.ts';
import { type AdminSection, adminOverview } from '../lib/admin-overview.ts';

const CARDS: Array<{
  id: keyof ReturnType<typeof adminOverview>;
  section: AdminSection;
  label: 'totalUsers' | 'paidUsers' | 'today' | 'last7';
}> = [
  { id: 'totalUsers', section: 'users', label: 'totalUsers' },
  { id: 'paidUsers', section: 'users', label: 'paidUsers' },
  { id: 'today', section: 'registrations', label: 'today' },
  { id: 'last7', section: 'registrations', label: 'last7' },
];

export function AdminOverviewCards({
  stats,
  userList,
  nowMs,
}: {
  stats: RegistrationStats;
  userList: AdminUserList;
  nowMs: number;
}) {
  const { t } = useI18n();
  const copy = t.account.admin.overview;
  const metrics = adminOverview(stats, userList, nowMs);
  return (
    <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {CARDS.map((card) => (
        <li key={card.id} className="min-w-0">
          <a href={`#${card.section}`} className="block h-full min-w-0">
            <Card className="h-full">
              <Card.Header>
                <Card.Title className="text-sm font-medium text-muted">
                  {copy[card.label]}
                </Card.Title>
              </Card.Header>
              <Card.Content>
                <p className="text-2xl font-semibold tabular-nums">
                  {metrics[card.id]}
                </p>
              </Card.Content>
            </Card>
          </a>
        </li>
      ))}
    </ul>
  );
}
