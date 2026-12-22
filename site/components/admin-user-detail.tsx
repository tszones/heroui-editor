import { Avatar, Drawer } from '@heroui/react';
import { UserRound } from 'lucide-react';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import type { AdminUser } from '../lib/admin-api.ts';
import {
  formatAdminAmount,
  formatShanghaiDateTime,
} from '../lib/admin-overview.ts';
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

function DetailRow({ label, children }: { label: string; children: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted">{label}</dt>
      <dd className="mt-1 break-words">{children}</dd>
    </div>
  );
}

export function AdminUserDetail({ user }: { user: AdminUser }) {
  const { t, locale } = useI18n();
  const copy = t.account.admin.users;
  const name = user.name || copy.unnamed;
  const latest = user.latestPurchase;
  const amount = latest
    ? formatAdminAmount(latest.cents, latest.currency, locale)
    : '';
  const when = latest ? formatShanghaiDateTime(latest.createdAt, locale) : '';
  const latestText = latest ? `${amount} · ${when}` : copy.noPurchase;
  return (
    <Drawer.Body className="min-w-0">
      <div className="flex items-center gap-3">
        <AdminUserAvatar user={user} />
        <Drawer.Heading className="text-lg font-semibold">
          {name}
        </Drawer.Heading>
      </div>
      <dl className="mt-6 grid gap-4 text-sm">
        <DetailRow label={copy.email}>{user.email}</DetailRow>
        <DetailRow label={copy.role}>
          {user.isAdmin ? copy.administrator : copy.regularUser}
        </DetailRow>
        <DetailRow label={copy.emailVerified}>
          {user.emailVerified ? copy.verified : copy.unverified}
        </DetailRow>
        <DetailRow label={copy.provider}>
          {user.provider === 'github' ? copy.github : copy.emailProvider}
        </DetailRow>
        <DetailRow label={copy.createdAt}>
          {formatShanghaiDateTime(user.createdAt, locale)}
        </DetailRow>
        <DetailRow label={copy.payment}>
          {user.paid ? copy.paid : copy.unpaid}
        </DetailRow>
        <DetailRow label={copy.orders}>{String(user.paidOrderCount)}</DetailRow>
        <DetailRow label={copy.latestPurchase}>{latestText}</DetailRow>
      </dl>
    </Drawer.Body>
  );
}

export function adminUserLabel(
  user: AdminUser,
  unnamed: string,
  template: string
) {
  return formatMessage(template, { name: user.name || unnamed });
}
