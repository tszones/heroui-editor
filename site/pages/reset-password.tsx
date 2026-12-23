import { buttonVariants } from '@heroui/react';
import { useState, useSyncExternalStore } from 'react';
import { Link } from 'wouter';
import {
  AccessErrorMessage,
  AccessLoading,
  AccessPage,
  PasswordField,
  StatusText,
} from '../components/account-access.tsx';
import { LoadingButton } from '../components/loading-button.tsx';
import { useI18n } from '../i18n/provider.tsx';
import {
  checkLink,
  getLink,
  getServerLink,
  linkSubscription,
  resetPassword,
} from '../lib/account-link-store.ts';
import '../route-utilities/reset-password.css';

const wideLink = buttonVariants({ fullWidth: true, className: 'h-10' });

export function ResetPasswordPage() {
  const { locale, t } = useI18n();
  const copy = t.account.access;
  const [password, setPassword] = useState('');
  const link = useSyncExternalStore(
    linkSubscription(locale),
    getLink,
    getServerLink
  );
  if (link.step === 'checking') return <AccessLoading />;
  if (link.step === 'done')
    return (
      <AccessPage title={copy.reset.doneTitle}>
        <StatusText>{copy.reset.done}</StatusText>
        <Link href="/login" className={wideLink + ' mt-6'}>
          {t.account.signIn}
        </Link>
      </AccessPage>
    );
  const wrongPage = link.purpose !== undefined && link.purpose !== 'reset';
  if (link.step === 'none' || link.step === 'failed' || wrongPage) {
    const error = link.error ?? 'linkInvalid';
    const retry = error === 'requestFailed' || error === 'tooManyAttempts';
    return (
      <AccessPage title={copy.reset.title}>
        <div className="flex flex-col gap-4">
          <AccessErrorMessage error={error} />
          {retry ? (
            <LoadingButton
              fullWidth
              busy={false}
              className="h-10"
              label={copy.tryAgain}
              statusLabel={copy.loading}
              onPress={() => void checkLink(locale)}
            />
          ) : (
            <Link href="/forgot-password" className={wideLink}>
              {copy.sendNewLink}
            </Link>
          )}
        </div>
      </AccessPage>
    );
  }
  const busy = link.step === 'working';
  return (
    <AccessPage title={copy.reset.title}>
      <form
        method="post"
        aria-busy={busy}
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) void resetPassword(password);
        }}
      >
        <PasswordField kind="new" value={password} onChange={setPassword} />
        <AccessErrorMessage error={link.error ?? null} />
        <LoadingButton
          type="submit"
          fullWidth
          busy={busy}
          className="mt-1 h-10"
          label={copy.reset.submit}
          statusLabel={copy.working}
        />
      </form>
    </AccessPage>
  );
}
