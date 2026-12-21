import { formatMessage, useI18n } from '../i18n/provider.tsx';
import type { AdminUserList, RegistrationStats } from '../lib/admin-api.ts';
import type { AdminSection } from '../lib/admin-overview.ts';
import { AdminOverviewCards } from './admin-overview-cards.tsx';
import { AdminStatsTable } from './admin-stats-table.tsx';
import { AdminUsersTable } from './admin-users-table.tsx';

function SectionTitle({ children }: { children: string }) {
  return <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>;
}

export function AdminReady({
  section,
  stats,
  userList,
  nowMs,
}: {
  section: AdminSection;
  stats: RegistrationStats;
  userList: AdminUserList;
  nowMs: number;
}) {
  const { t } = useI18n();
  const copy = t.account.admin;
  if (section === 'registrations') {
    return (
      <>
        <SectionTitle>{copy.nav.registrations}</SectionTitle>
        <p className="mt-2 mb-4 text-sm text-muted">
          {formatMessage(copy.totalValue, { count: stats.total })}
        </p>
        <AdminStatsTable stats={stats} />
      </>
    );
  }
  const usersOnly = section === 'users';
  return (
    <>
      <SectionTitle>
        {usersOnly ? copy.users.title : copy.overview.title}
      </SectionTitle>
      <AdminOverviewCards stats={stats} userList={userList} nowMs={nowMs} />
      <AdminUsersTable userList={userList} showHeading={!usersOnly} />
    </>
  );
}
