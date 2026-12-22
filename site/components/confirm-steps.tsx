import { buttonVariants } from '@heroui/react';
import { Link, Redirect } from 'wouter';
import { localizePath } from '../i18n/config.ts';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { checkLink, type LinkState } from '../lib/account-link-store.ts';
import { reloadOverview } from '../lib/account-overview-store.ts';
import { forgetNext, localDestination } from '../lib/after-confirm.ts';
import { signOut } from '../lib/auth-store.ts';
import {
  AccessErrorMessage,
  AccessLoading,
  AccessPage,
  StatusText,
  useAccessErrorText,
} from './account-access.tsx';
import { SendConfirmation, useOverview } from './confirm-email.tsx';
import { LoadingButton } from './loading-button.tsx';

export const wideLink = buttonVariants({ fullWidth: true, className: 'h-10' });

export function loginHref(next: string) {
  const here = next
    ? '/confirm-email?next=' + encodeURIComponent(next)
    : '/confirm-email';
  return '/login?next=' + encodeURIComponent(here);
}

/** Back to the page that asked for a confirmed address, or a short answer. */
export function Confirmed({
  title,
  text,
  next,
  stay = false,
}: {
  title: string;
  text: string;
  next: string;
  /** Shows the text first, with a button to go on. */
  stay?: boolean;
}) {
  const { locale, t } = useI18n();
  const target = '~' + localDestination(locale, next || '/account');
  if (next && !stay) {
    forgetNext();
    return <Redirect to={target} replace />;
  }
  return (
    <AccessPage title={title}>
      <StatusText>{text}</StatusText>
      <Link href={target} className={wideLink + ' mt-6'}>
        {t.account.access.continue}
      </Link>
    </AccessPage>
  );
}

/** Without a link: what a visitor sees who has to confirm before buying. */
export function Waiting({
  next,
  error,
}: {
  next: string;
  error?: LinkState['error'];
}) {
  const { t } = useI18n();
  const copy = t.account.access;
  const errorText = useAccessErrorText();
  const { value, error: loadError } = useOverview();
  // A second click on a link that has done its work is not a problem.
  if (value?.confirmed && error)
    return (
      <Confirmed
        title={copy.confirm.doneTitle}
        text={
          errorText(error) +
          ' ' +
          formatMessage(copy.confirm.done, { email: value.email })
        }
        next={next}
        stay
      />
    );
  if (value?.confirmed)
    return (
      <Confirmed
        title={copy.confirm.doneTitle}
        text={formatMessage(copy.confirm.done, { email: value.email })}
        next={next}
      />
    );
  if (!value && !loadError) return <AccessLoading />;
  return (
    <AccessPage title={copy.confirm.title}>
      <div className="flex flex-col gap-4">
        <AccessErrorMessage error={error ?? loadError} />
        {value ? (
          <>
            <SendConfirmation fullWidth overview={value} next={next} />
            <Link
              href="/account"
              className="mt-2 self-start text-sm font-medium text-foreground underline underline-offset-4"
            >
              {copy.confirm.otherEmail}
            </Link>
          </>
        ) : (
          <LoadingButton
            fullWidth
            busy={false}
            className="h-10"
            label={copy.tryAgain}
            statusLabel={copy.loading}
            onPress={() => void reloadOverview()}
          />
        )}
      </div>
    </AccessPage>
  );
}

export function SignInFirst({ next, title }: { next: string; title: string }) {
  const { t } = useI18n();
  return (
    <AccessPage title={title}>
      <p>{t.account.access.confirm.signIn}</p>
      <Link href={loginHref(next)} className={wideLink + ' mt-6'}>
        {t.account.signIn}
      </Link>
    </AccessPage>
  );
}

export function FailedLink({ link, next }: { link: LinkState; next: string }) {
  const { locale, t } = useI18n();
  const copy = t.account.access;
  const error = link.error ?? 'requestFailed';
  const other = error === 'otherAccount';
  async function switchAccount() {
    await signOut();
    window.location.assign(localizePath(locale, loginHref(next)));
  }
  return (
    <AccessPage
      title={
        link.purpose?.startsWith('change-')
          ? copy.confirm.changeTitle
          : copy.confirm.title
      }
    >
      <div className="flex flex-col gap-4">
        <AccessErrorMessage error={error} />
        {error === 'emailTaken' ? (
          <Link href="/account" className={wideLink}>
            {copy.settings.title}
          </Link>
        ) : (
          <LoadingButton
            fullWidth
            busy={false}
            className="h-10"
            label={other ? copy.confirm.switchAccount : copy.tryAgain}
            statusLabel={copy.loading}
            onPress={() => void (other ? switchAccount() : checkLink(locale))}
          />
        )}
      </div>
    </AccessPage>
  );
}
