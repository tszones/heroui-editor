import { Input, Label, TextField } from '@heroui/react';
import type { ReactNode } from 'react';
import { useSyncExternalStore } from 'react';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import type { AccessError } from '../lib/account-access-api.ts';
import {
  getAuthServerSnapshot,
  getAuthSnapshot,
  subscribeAuth,
} from '../lib/auth-store.ts';
import { useSendCooldown } from '../lib/send-cooldown.ts';
import { LoadingButton } from './loading-button.tsx';
import { LoadingIcon } from './loading-icon.tsx';

const support = 'support@tszones.com';

export function useAuth() {
  return useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot
  );
}

/** The same column as the sign-in page. */
export function AccessPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="site-container flex justify-center py-12 sm:py-20">
      <Seo title={title + ' | HeroUI Editor'} description={title} noindex />
      <section className="w-full max-w-sm">
        <h1 className="mb-7 text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
      </section>
    </div>
  );
}

export function AccessLoading() {
  const { t } = useI18n();
  return (
    <div className="site-container flex min-h-64 items-center justify-center py-12">
      <LoadingIcon size="md" label={t.account.access.loading} />
    </div>
  );
}

/** Read out when it appears after an action. */
export function StatusText({ children }: { children: ReactNode }) {
  return <output className="block wrap-anywhere">{children}</output>;
}

export function useAccessErrorText() {
  const { t } = useI18n();
  const texts: Record<AccessError, string> = {
    ...t.account.errors,
    ...t.account.access.errors,
  };
  return (error: AccessError) => texts[error];
}

export function AccessErrorMessage({ error }: { error: AccessError | null }) {
  const text = useAccessErrorText();
  if (!error) return null;
  const [before, after] = text(error).split(support);
  return (
    <p
      role="alert"
      className="rounded-lg border border-[var(--danger)]/35 px-3 py-2 text-sm leading-5 text-danger-soft-foreground"
    >
      {before}
      {after === undefined ? null : (
        <>
          <a
            href={'mailto:' + support}
            className="font-medium underline underline-offset-4"
          >
            {support}
          </a>
          {after}
        </>
      )}
    </p>
  );
}

export function EmailField({
  label,
  value,
  onChange,
  autoComplete = 'email',
  variant,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  /** `secondary` keeps the field visible on a card. */
  variant?: 'secondary';
}) {
  const { t } = useI18n();
  return (
    <TextField
      isRequired
      name="email"
      type="email"
      value={value}
      onChange={onChange}
    >
      <Label>{label}</Label>
      <Input
        variant={variant}
        autoComplete={autoComplete}
        placeholder={t.account.auth.emailPlaceholder}
        className="h-10"
      />
    </TextField>
  );
}

export function PasswordField({
  kind,
  value,
  onChange,
  variant,
}: {
  kind: 'current' | 'new';
  value: string;
  onChange: (value: string) => void;
  variant?: 'secondary';
}) {
  const { t } = useI18n();
  const isNew = kind === 'new';
  return (
    <TextField
      isRequired
      name={kind + '-password'}
      type="password"
      value={value}
      onChange={onChange}
    >
      <Label>
        {isNew
          ? t.account.access.newPassword
          : t.account.access.settings.currentPassword}
      </Label>
      <Input
        variant={variant}
        autoComplete={kind + '-password'}
        minLength={isNew ? 8 : undefined}
        placeholder={
          isNew
            ? t.account.auth.registerPasswordPlaceholder
            : t.account.auth.loginPasswordPlaceholder
        }
        className="h-10"
      />
    </TextField>
  );
}

/** Sends a message again, with a pause so that nobody presses it in a row. */
export function SendButton({
  first,
  busy,
  fullWidth,
  onSend,
}: {
  /** The label before anything was sent. */
  first?: string;
  busy: boolean;
  fullWidth?: boolean;
  onSend: () => void;
}) {
  const { t } = useI18n();
  const copy = t.account.access;
  const seconds = useSendCooldown();
  return (
    <LoadingButton
      busy={busy}
      disabled={seconds > 0}
      fullWidth={fullWidth}
      variant={first ? 'primary' : 'secondary'}
      className="h-10"
      label={
        seconds > 0
          ? formatMessage(copy.sendAgainIn, { seconds })
          : (first ?? copy.sendAgain)
      }
      statusLabel={copy.sending}
      onPress={onSend}
    />
  );
}
