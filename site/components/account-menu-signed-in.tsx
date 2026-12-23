import { Button, Dropdown, Label } from '@heroui/react';
import { LayoutDashboard, LogOut, ReceiptText, Settings } from 'lucide-react';
import { localizePath, type Locale } from '../i18n/config.ts';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import type { SessionUser } from '../lib/account-api.ts';
import { signOut } from '../lib/auth-store.ts';
import { AccountAvatar } from './account-avatar.tsx';

function loginHref(location: string) {
  if (location.startsWith('/login') || location.startsWith('/register'))
    return '/login';
  return '/login?next=' + encodeURIComponent(location);
}

function avatarKey(user: SessionUser) {
  return user.id + '\0' + (user.image ?? '');
}

function AccountIdentity({ user }: { user: SessionUser }) {
  return (
    <div className="flex max-w-56 items-center gap-2 px-3 py-2">
      <AccountAvatar
        key={avatarKey(user)}
        image={user.image}
        placement="menu"
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{user.name}</p>
        <p className="truncate text-xs text-muted">{user.email}</p>
      </div>
    </div>
  );
}

function handleAccountAction(
  key: string | number,
  location: string,
  locale: Locale
) {
  if (key === 'sign-out') {
    void signOut().then(() => {
      if (['/purchases', '/account'].includes(location))
        window.location.assign(localizePath(locale, '/'));
    });
  }
  if (key === 'purchases')
    window.location.assign(localizePath(locale, '/purchases'));
  if (key === 'account')
    window.location.assign(localizePath(locale, '/account'));
  if (key === 'admin') window.location.assign(localizePath(locale, '/admin'));
}

function AdminMenuItem({ label }: { label: string }) {
  return (
    <Dropdown.Item id="admin" textValue={label}>
      <LayoutDashboard aria-hidden="true" className="size-4" />
      <Label>{label}</Label>
    </Dropdown.Item>
  );
}

/** The signed-in account menu loads after the session is known. */
export function SignedInAccountMenu({
  user,
  location,
  locale,
  isOpen,
  onOpenChange,
}: {
  user: SessionUser;
  location: string;
  locale: Locale;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  return (
    <Dropdown isOpen={isOpen} onOpenChange={onOpenChange}>
      <Button
        isIconOnly
        variant="secondary"
        aria-label={formatMessage(t.account.accountMenuLabel, {
          email: user.email,
        })}
        className="site-header-cta site-header-account"
      >
        <AccountAvatar
          key={avatarKey(user)}
          image={user.image}
          placement="button"
        />
      </Button>
      <Dropdown.Popover placement="bottom end">
        <AccountIdentity user={user} />
        <Dropdown.Menu
          aria-label={t.account.accountMenu}
          onAction={(key) => handleAccountAction(key, location, locale)}
        >
          {user.isAdmin === true ? (
            <AdminMenuItem label={t.account.admin.title} />
          ) : null}
          <Dropdown.Item id="purchases" textValue={t.account.purchases}>
            <ReceiptText aria-hidden="true" className="size-4" />
            <Label>{t.account.purchases}</Label>
          </Dropdown.Item>
          <Dropdown.Item
            id="account"
            textValue={t.account.access.settings.title}
          >
            <Settings aria-hidden="true" className="size-4" />
            <Label>{t.account.access.settings.title}</Label>
          </Dropdown.Item>
          <Dropdown.Item id="sign-out" textValue={t.account.signOut}>
            <LogOut aria-hidden="true" className="size-4" />
            <Label>{t.account.signOut}</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

export { loginHref };
