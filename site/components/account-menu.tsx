import { Button, buttonVariants } from '@heroui/react';
import { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { Link, useLocation } from 'wouter';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import {
  ensureAuth,
  getAuthServerSnapshot,
  getAuthSnapshot,
  subscribeAuth,
} from '../lib/auth-store.ts';
import { cn } from '../lib/cn.ts';
import { AccountAvatar } from './account-avatar.tsx';

const SignedInAccountMenu = lazy(async () => ({
  default: (await import('./account-menu-signed-in.tsx')).SignedInAccountMenu,
}));

function loginHref(location: string) {
  if (location.startsWith('/login') || location.startsWith('/register'))
    return '/login';
  return '/login?next=' + encodeURIComponent(location);
}

function avatarKey(user: { id: string; image?: string | null }) {
  return user.id + '\0' + (user.image ?? '');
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
  const [open, setOpen] = useState(false);
  const { locale, t } = useI18n();
  const auth = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot
  );
  if (typeof window !== 'undefined') ensureAuth();
  if (!auth.user) return <SignInLink location={location} />;
  const user = auth.user;
  return (
    <Suspense
      fallback={
        <Button
          isIconOnly
          variant="secondary"
          aria-label={formatMessage(t.account.accountMenuLabel, {
            email: user.email,
          })}
          aria-haspopup="true"
          aria-expanded={open}
          className="site-header-cta site-header-account"
          onPress={() => setOpen(true)}
        >
          <AccountAvatar
            key={avatarKey(user)}
            image={user.image}
            placement="button"
          />
        </Button>
      }
    >
      <SignedInAccountMenu
        user={user}
        location={location}
        locale={locale}
        isOpen={open}
        onOpenChange={setOpen}
      />
    </Suspense>
  );
}
