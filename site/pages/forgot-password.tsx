import { type FormEvent, type ReactNode, useState } from 'react';
import { Link, useSearch } from 'wouter';
import {
  AccessErrorMessage,
  AccessPage,
  EmailField,
  SendButton,
  StatusText,
} from '../components/account-access.tsx';
import { LoadingButton } from '../components/loading-button.tsx';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { type AccessError, accountAccess } from '../lib/account-access-api.ts';
import { endSendCooldown, startSendCooldown } from '../lib/send-cooldown.ts';
import '../route-utilities/forgot-password.css';

const linkClass =
  'text-sm font-medium text-foreground underline underline-offset-4';

/** The same for every address: only its inbox says whether there is an account. */
function SentStep({
  email,
  back,
  busy,
  error,
  onSend,
  onOther,
}: {
  email: string;
  back: ReactNode;
  busy: boolean;
  error: AccessError | null;
  onSend: () => void;
  onOther: () => void;
}) {
  const { t } = useI18n();
  const copy = t.account.access;
  return (
    <AccessPage title={copy.forgot.sentTitle}>
      <div className="flex flex-col gap-4">
        <StatusText>{formatMessage(copy.forgot.sent, { email })}</StatusText>
        <AccessErrorMessage error={error} />
        <SendButton fullWidth busy={busy} onSend={onSend} />
        <div className="mt-2 flex flex-wrap justify-between gap-3">
          {back}
          <button
            type="button"
            className={linkClass + ' cursor-pointer'}
            onClick={onOther}
          >
            {copy.forgot.otherEmail}
          </button>
        </div>
      </div>
    </AccessPage>
  );
}

export function ForgotPasswordPage() {
  const { locale, t } = useI18n();
  const copy = t.account.access;
  const next = new URLSearchParams(useSearch()).get('next');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AccessError | null>(null);
  async function send() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await accountAccess.forgot(email, locale);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    startSendCooldown();
    setSent(true);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send();
  }
  const back = (
    <Link
      href={'/login' + (next ? '?next=' + encodeURIComponent(next) : '')}
      className={linkClass}
    >
      {copy.forgot.back}
    </Link>
  );
  if (sent)
    return (
      <SentStep
        email={email.trim()}
        back={back}
        busy={busy}
        error={error}
        onSend={() => void send()}
        onOther={() => {
          endSendCooldown();
          setError(null);
          setSent(false);
        }}
      />
    );
  return (
    <AccessPage title={copy.forgot.title}>
      <form
        method="post"
        aria-busy={busy}
        onSubmit={submit}
        className="flex flex-col gap-4"
      >
        <EmailField
          label={t.account.auth.emailLabel}
          value={email}
          onChange={setEmail}
        />
        <AccessErrorMessage error={error} />
        <LoadingButton
          type="submit"
          fullWidth
          busy={busy}
          className="mt-1 h-10"
          label={copy.forgot.submit}
          statusLabel={copy.sending}
        />
      </form>
      <p className="mt-6">{back}</p>
    </AccessPage>
  );
}
