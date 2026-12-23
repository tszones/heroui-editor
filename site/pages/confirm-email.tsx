import { useSyncExternalStore } from 'react';
import { Link, Redirect, useSearch } from 'wouter';
import {
  AccessErrorMessage,
  AccessLoading,
  AccessPage,
  StatusText,
  useAuth,
} from '../components/account-access.tsx';
import {
  Confirmed,
  FailedLink,
  loginHref,
  SignInFirst,
  Waiting,
  wideLink,
} from '../components/confirm-steps.tsx';
import { LoadingButton } from '../components/loading-button.tsx';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import {
  confirmLink,
  getLink,
  getServerLink,
  linkSubscription,
} from '../lib/account-link-store.ts';
import { rememberedNext, rememberNext } from '../lib/after-confirm.ts';
import { safeNext } from '../lib/safe-next.ts';
import '../route-utilities/confirm-email.css';

function useNext() {
  return safeNext(new URLSearchParams(useSearch()).get('next'), '');
}

export function ConfirmEmailPage() {
  const { locale, t } = useI18n();
  const copy = t.account.access.confirm;
  const asked = useNext();
  const auth = useAuth();
  const link = useSyncExternalStore(
    linkSubscription(locale),
    getLink,
    getServerLink
  );
  if (link.step === 'checking' || auth.status === 'loading')
    return <AccessLoading />;
  const next = asked || rememberedNext();
  const dead =
    link.error === 'linkUsed' ||
    link.error === 'linkExpired' ||
    link.error === 'linkInvalid';
  if (link.step === 'none' || dead) {
    if (!auth.user)
      return dead ? (
        <AccessPage title={copy.title}>
          <AccessErrorMessage error={link.error ?? null} />
          <Link href={loginHref(next)} className={wideLink + ' mt-6'}>
            {t.account.signIn}
          </Link>
        </AccessPage>
      ) : (
        <Redirect to={loginHref(next)} replace />
      );
    if (asked) rememberNext(asked);
    return <Waiting next={next} error={link.error} />;
  }
  if (link.step === 'failed') return <FailedLink link={link} next={next} />;
  const change = link.purpose !== 'confirm';
  if (link.step === 'done') {
    if (link.purpose === 'change-from')
      return (
        <AccessPage title={copy.changeSentTitle}>
          <StatusText>
            {formatMessage(copy.changeSent, { email: link.sentTo ?? '' })}
          </StatusText>
        </AccessPage>
      );
    return (
      <Confirmed
        title={change ? copy.changedTitle : copy.doneTitle}
        text={formatMessage(change ? copy.changed : copy.done, {
          email: auth.user?.email ?? '',
        })}
        next={next}
      />
    );
  }
  const title = change ? copy.changeTitle : copy.title;
  if (!auth.user) return <SignInFirst next={next} title={title} />;
  return (
    <AccessPage title={title}>
      <p className="wrap-anywhere">
        {formatMessage(change ? copy.change : copy.done, {
          email: link.newEmail ?? auth.user.email,
        })}
      </p>
      <LoadingButton
        fullWidth
        busy={link.step === 'working'}
        className="mt-6 h-10"
        label={change ? t.account.access.settings.changeEmail : title}
        statusLabel={t.account.access.working}
        onPress={() => void confirmLink(locale)}
      />
    </AccessPage>
  );
}
