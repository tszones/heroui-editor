import { Button, Drawer, Table } from '@heroui/react';
import { useState } from 'react';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import type { AdminUser, AdminUserList } from '../lib/admin-api.ts';
import { formatShanghaiDateTime } from '../lib/admin-overview.ts';
import {
  AdminUserAvatar,
  AdminUserDetail,
  adminUserLabel,
} from './admin-user-detail.tsx';

export { AdminUserAvatar } from './admin-user-detail.tsx';

type UsersCopy = ReturnType<typeof useI18n>['t']['account']['admin']['users'];

function userRow(
  user: AdminUser,
  locale: string,
  copy: UsersCopy,
  onOpen: (id: string) => void
) {
  const name = user.name || copy.unnamed;
  return (
    <Table.Row key={user.id} id={user.id}>
      <Table.Cell>
        <div className="flex items-center gap-3">
          <AdminUserAvatar user={user} />
          <Button
            variant="ghost"
            size="sm"
            className="h-auto max-w-48 min-w-0 justify-start px-1"
            aria-label={adminUserLabel(user, copy.unnamed, copy.viewUser)}
            onPress={() => onOpen(user.id)}
          >
            <span className="truncate" title={name}>
              {name}
            </span>
          </Button>
        </div>
      </Table.Cell>
      <Table.Cell className="max-w-56 truncate">{user.email}</Table.Cell>
      <Table.Cell className="whitespace-nowrap">
        {user.isAdmin ? copy.administrator : copy.regularUser}
      </Table.Cell>
      <Table.Cell className="whitespace-nowrap">
        {user.emailVerified ? copy.verified : copy.unverified}
      </Table.Cell>
      <Table.Cell>
        {user.provider === 'github' ? copy.github : copy.emailProvider}
      </Table.Cell>
      <Table.Cell className="whitespace-nowrap tabular-nums">
        <time dateTime={new Date(user.createdAt).toISOString()}>
          {formatShanghaiDateTime(user.createdAt, locale)}
        </time>
      </Table.Cell>
      <Table.Cell className="whitespace-nowrap">
        {user.paid ? copy.paid : copy.unpaid}
      </Table.Cell>
      <Table.Cell className="tabular-nums">{user.paidOrderCount}</Table.Cell>
    </Table.Row>
  );
}

function UserColumns({ copy }: { copy: UsersCopy }) {
  return (
    <Table.Header>
      <Table.Column isRowHeader>{copy.name}</Table.Column>
      <Table.Column>{copy.email}</Table.Column>
      <Table.Column>{copy.role}</Table.Column>
      <Table.Column>{copy.emailVerified}</Table.Column>
      <Table.Column>{copy.provider}</Table.Column>
      <Table.Column>{copy.createdAt}</Table.Column>
      <Table.Column>{copy.payment}</Table.Column>
      <Table.Column>{copy.orders}</Table.Column>
    </Table.Header>
  );
}

function UserDetailDrawer({
  user,
  onClose,
}: {
  user: AdminUser | null;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const copy = t.account.admin;
  return (
    <Drawer
      isOpen={user !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Drawer.Backdrop>
        <Drawer.Content placement="right">
          <Drawer.Dialog
            className="w-full max-w-md"
            aria-label={
              user
                ? adminUserLabel(user, copy.users.unnamed, copy.users.viewUser)
                : copy.users.title
            }
          >
            <Drawer.CloseTrigger aria-label={copy.close} />
            {user ? <AdminUserDetail user={user} /> : null}
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
}

export function AdminUsersTable({
  userList,
  showHeading = true,
}: {
  userList: AdminUserList;
  showHeading?: boolean;
}) {
  const { t, locale } = useI18n();
  const copy = t.account.admin.users;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected =
    userList.users.find((user) => user.id === selectedId) ?? null;
  return (
    <section className="mt-8 min-w-0" aria-labelledby="admin-users-title">
      <h2
        id="admin-users-title"
        className={showHeading ? 'text-lg font-semibold' : 'sr-only'}
      >
        {copy.title}
      </h2>
      <p
        className={
          showHeading
            ? 'mt-2 mb-4 text-sm text-muted'
            : 'mb-4 text-sm text-muted'
        }
      >
        {formatMessage(copy.totalValue, {
          count: userList.total,
          loaded: userList.users.length,
        })}
      </p>
      <Table variant="secondary" className="w-full min-w-0">
        <Table.ScrollContainer>
          <Table.Content aria-label={copy.title} className="min-w-[960px]">
            <UserColumns copy={copy} />
            <Table.Body renderEmptyState={() => copy.empty}>
              {userList.users.map((user) =>
                userRow(user, locale, copy, setSelectedId)
              )}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      <UserDetailDrawer user={selected} onClose={() => setSelectedId(null)} />
    </section>
  );
}
