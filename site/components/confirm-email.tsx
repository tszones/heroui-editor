import { buttonVariants } from '@heroui/react';
import { useState, useSyncExternalStore } from 'react';
import { Link } from 'wouter';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import {
  type AccessError,
  type AccountOverview,
  accountAccess,
} from '../lib/account-access-api.ts';
import {
  getOverview,
  getServerOverview,
  reloadOverview,
  subscribeOverview,
} from '../lib/account-overview-store.ts';
import { startSendCooldown } from '../lib/send-cooldown.ts';
import {
  AccessErrorMessage,
  SendButton,
  StatusText,
  useAuth,
} from './account-access.tsx';

export function useOverview() {
  return useSyncExternalStore(
    subscribeOverview,
    getOverview,
    getServerOverview
  );
}

/** Says where the confirmation is and sends it, or sends it again. */
export function SendConfirmation({
  overview,
  next,
  fullWidth,
}: {
  overview: AccountOverview;
  next?: string;
  fullWidth?: boolean;
}) {
  const { locale, t } = useI18n();
  const copy = t.account.access.confirm;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AccessError | null>(null);
  async function send() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await accountAccess.sendConfirmation(locale, next);
    setBusy(false);
    if (result.ok) startSendCooldown();
    else if (result.error !== 'alreadyConfirmed') setError(result.error);
    void reloadOverview();
  }
  const sent = overview.confirmationSent;
  return (
    <div className="flex flex-col items-start gap-4">
      <StatusText>
        {formatMessage(sent ? copy.sent : copy.notSent, {
          email: overview.email,
        })}
      </StatusText>
      <AccessErrorMessage error={error} />
      <SendButton
        fullWidth={fullWidth}
        first={sent ? undefined : copy.send}
        busy={busy}
        onSend={() => void send()}
      />
    </div>
  );
}

/** On account pages, until the address is confirmed. */
export function ConfirmEmailNotice({ next }: { next: string }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const copy = t.account.access.confirm;
  if (user?.emailVerified !== false) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator bg-surface px-4 py-3">
      <p className="min-w-0 text-sm wrap-anywhere">
        {formatMessage(copy.notSent, { email: user.email })}
      </p>
      <Link
        href={'/confirm-email?next=' + encodeURIComponent(next)}
        className={buttonVariants({ size: 'sm', variant: 'secondary' })}
      >
        {copy.title}
      </Link>
    </div>
  );
}
