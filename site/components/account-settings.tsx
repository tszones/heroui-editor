import { AlertDialog, Button, Chip } from '@heroui/react';
import { type FormEvent, type ReactNode, useState } from 'react';
import { localizePath } from '../i18n/config.ts';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import {
  type AccessError,
  type AccountOverview,
  accountAccess,
} from '../lib/account-access-api.ts';
import { reloadOverview } from '../lib/account-overview-store.ts';
import { signOut } from '../lib/auth-store.ts';
import { toast } from '../lib/toast.ts';
import {
  AccessErrorMessage,
  EmailField,
  PasswordField,
  StatusText,
} from './account-access.tsx';
import { SendConfirmation } from './confirm-email.tsx';
import { LoadingButton } from './loading-button.tsx';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-separator bg-surface p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function EmailSettings({ overview }: { overview: AccountOverview }) {
  const { locale, t } = useI18n();
  const access = t.account.access;
  const copy = access.settings;
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AccessError | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await accountAccess.changeEmail(email, locale);
    if (result.ok) {
      setEmail('');
      await reloadOverview();
    } else setError(result.error);
    setBusy(false);
  }
  const { change } = overview;
  return (
    <Section title={copy.email}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="min-w-0 wrap-anywhere">{overview.email}</span>
        <Chip
          size="sm"
          variant="soft"
          color={overview.confirmed ? 'success' : 'warning'}
        >
          {overview.confirmed ? copy.confirmed : copy.unconfirmed}
        </Chip>
      </div>
      {overview.confirmed ? null : (
        <div className="mt-4">
          <SendConfirmation overview={overview} />
        </div>
      )}
      <form
        method="post"
        aria-busy={busy}
        onSubmit={(event) => void submit(event)}
        className="mt-6 flex flex-col items-start gap-4 border-t border-separator pt-5"
      >
        <div className="w-full max-w-sm">
          <EmailField
            label={copy.newEmail}
            value={email}
            onChange={setEmail}
            autoComplete="off"
            variant="secondary"
          />
        </div>
        <AccessErrorMessage error={error} />
        {change && !error ? (
          <StatusText>
            {change.waitingFor === 'current'
              ? formatMessage(copy.waitingCurrent, { email: overview.email })
              : formatMessage(access.confirm.changeSent, {
                  email: change.email,
                })}
          </StatusText>
        ) : null}
        <LoadingButton
          type="submit"
          variant="secondary"
          busy={busy}
          label={copy.changeEmail}
          statusLabel={access.sending}
        />
      </form>
    </Section>
  );
}

export function PasswordSettings({ hasPassword }: { hasPassword: boolean }) {
  const { t } = useI18n();
  const copy = t.account.access.settings;
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AccessError | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await accountAccess.changePassword(current, next);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setCurrent('');
    setNext('');
    toast.success(copy.passwordChanged);
  }
  return (
    <Section title={copy.password}>
      {hasPassword ? (
        <form
          method="post"
          aria-busy={busy}
          onSubmit={(event) => void submit(event)}
          className="flex flex-col items-start gap-4"
        >
          <div className="flex w-full max-w-sm flex-col gap-4">
            <PasswordField
              variant="secondary"
              kind="current"
              value={current}
              onChange={setCurrent}
            />
            <PasswordField
              variant="secondary"
              kind="new"
              value={next}
              onChange={setNext}
            />
          </div>
          <AccessErrorMessage error={error} />
          <LoadingButton
            type="submit"
            variant="secondary"
            busy={busy}
            label={copy.changePassword}
            statusLabel={t.account.access.working}
          />
        </form>
      ) : (
        <p>{copy.github}</p>
      )}
    </Section>
  );
}

export function DeviceSettings() {
  const { locale, t } = useI18n();
  const access = t.account.access;
  const copy = access.settings;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AccessError | null>(null);
  async function leave() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await accountAccess.signOutAll();
    if (!result.ok) {
      setBusy(false);
      return setError(result.error);
    }
    await signOut();
    window.location.assign(localizePath(locale, '/login'));
  }
  return (
    <Section title={copy.devices}>
      <AlertDialog>
        <Button variant="secondary">{copy.signOutAll}</Button>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-md">
              <AlertDialog.Header>
                <AlertDialog.Heading>
                  {copy.signOutAllTitle}
                </AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>{copy.signOutAllBody}</p>
                <div className="mt-3 empty:hidden">
                  <AccessErrorMessage error={error} />
                </div>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button slot="close" variant="tertiary" isDisabled={busy}>
                  {access.cancel}
                </Button>
                <LoadingButton
                  busy={busy}
                  label={copy.signOutAll}
                  statusLabel={access.working}
                  onPress={() => void leave()}
                />
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
    </Section>
  );
}
