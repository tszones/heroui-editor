import { Avatar, Table } from '@heroui/react';
import { UserRound } from 'lucide-react';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import type { AdminUser, AdminUserList } from '../lib/admin-api.ts';
import { safeAvatarUrl } from '../lib/avatar-url.ts';

export function AdminUserAvatar({ user }: { user: AdminUser }) {
  const image = safeAvatarUrl(user.image);
  const initial = Array.from(user.name.trim())[0];
  return (
    <Avatar size="sm" aria-label={user.name || user.email}>
      {image ? <Avatar.Image src={image} alt="" loading="lazy" /> : null}
      <Avatar.Fallback>
        {initial || <UserRound className="size-4" aria-hidden="true" />}
      </Avatar.Fallback>
    </Avatar>
  );
}

type UsersCopy = ReturnType<typeof useI18n>['t']['account']['admin']['users'];

function userRow(
  user: AdminUser,
  dateTime: Intl.DateTimeFormat,
  copy: UsersCopy
) {
  return (
    <Table.Row key={user.id} id={user.id}>
      <Table.Cell>
        <div className="flex items-center gap-3">
          <AdminUserAvatar user={user} />
          <span className="max-w-48 truncate" title={user.name}>
            {user.name || copy.unnamed}
          </span>
        </div>
      </Table.Cell>
      <Table.Cell>{user.email}</Table.Cell>
      <Table.Cell>
        {user.provider === 'github' ? copy.github : copy.emailProvider}
      </Table.Cell>
      <Table.Cell className="whitespace-nowrap tabular-nums">
        <time dateTime={new Date(user.createdAt).toISOString()}>
          {dateTime.format(user.createdAt)}
        </time>
      </Table.Cell>
      <Table.Cell className="whitespace-nowrap">
        {user.paid ? copy.paid : copy.unpaid}
      </Table.Cell>
    </Table.Row>
  );
}

export function AdminUsersTable({ userList }: { userList: AdminUserList }) {
  const { t, locale } = useI18n();
  const copy = t.account.admin.users;
  const dateTime = new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return (
    <section className="mt-10 min-w-0" aria-labelledby="admin-users-title">
      <h2 id="admin-users-title" className="text-lg font-semibold">
        {copy.title}
      </h2>
      <p className="mt-2 mb-4 text-sm text-muted">
        {formatMessage(copy.totalValue, {
          count: userList.total,
          loaded: userList.users.length,
        })}
      </p>
      <Table variant="secondary" className="w-full min-w-0">
        <Table.ScrollContainer>
          <Table.Content aria-label={copy.title} className="min-w-[800px]">
            <Table.Header>
              <Table.Column isRowHeader>{copy.name}</Table.Column>
              <Table.Column>{copy.email}</Table.Column>
              <Table.Column>{copy.provider}</Table.Column>
              <Table.Column>{copy.createdAt}</Table.Column>
              <Table.Column>{copy.payment}</Table.Column>
            </Table.Header>
            <Table.Body renderEmptyState={() => copy.empty}>
              {userList.users.map((user) => userRow(user, dateTime, copy))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </section>
  );
}
