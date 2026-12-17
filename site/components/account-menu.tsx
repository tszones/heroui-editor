import { Button, buttonVariants, Dropdown, Label } from '@heroui/react';
import { LogOut, ReceiptText, UserRound } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Link, useLocation } from 'wouter';
import { localizePath } from '../i18n/config.ts';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import {
  ensureAuth,
  getAuthServerSnapshot,
  getAuthSnapshot,
  signOut,
  subscribeAuth,
} from '../lib/auth-store.ts';
import { cn } from '../lib/cn.ts';

function loginHref(location: string) {
  if (location.startsWith('/login') || location.startsWith('/register'))
    return '/login';
  return '/login?next=' + encodeURIComponent(location);
}

function SignInLink({ location }: { location: string }) {
  const { t } = useI18n();
  return (
    <Link
      href={loginHref(location)}
      aria-label={t.account.signIn}
      className={cn(
        buttonVariants({ variant: 'secondary' }),
        'site-header-cta shrink-0'
      )}
    >
      <span>{t.account.signIn}</span>
    </Link>
  );
}

export function AccountMenu() {
  const [location] = useLocation();
  const { locale, t } = useI18n();
  const auth = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot
  );
  if (typeof window !== 'undefined') ensureAuth();
  if (!auth.user) return <SignInLink location={location} />;
  const { user } = auth;
  return (
    <Dropdown>
      <Button
        isIconOnly
        variant="secondary"
        aria-label={formatMessage(t.account.accountMenuLabel, {
          email: user.email,
        })}
        className="site-header-cta site-header-account"
      >
        <UserRound aria-hidden="true" className="size-4 shrink-0" />
      </Button>
      <Dropdown.Popover placement="bottom end">
        <div className="max-w-56 px-3 py-2">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
        <Dropdown.Menu
          aria-label={t.account.accountMenu}
          onAction={(key) => {
            if (key === 'sign-out') {
              void signOut().then(() => {
                if (location.startsWith('/purchases'))
                  window.location.assign(localizePath(locale, '/'));
              });
            }
            if (key === 'purchases')
              window.location.assign(localizePath(locale, '/purchases'));
          }}
        >
          <Dropdown.Item id="purchases" textValue={t.account.purchases}>
            <ReceiptText aria-hidden="true" className="size-4" />
            <Label>{t.account.purchases}</Label>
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
