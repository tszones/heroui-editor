import { Input, Label, TextField } from '@heroui/react';
import { useState, useSyncExternalStore } from 'react';
import { Redirect, useSearch } from 'wouter';
import { LoadingButton } from '../components/loading-button.tsx';
import { LoadingIcon } from '../components/loading-icon.tsx';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import {
  getAuthServerSnapshot,
  getAuthSnapshot,
  subscribeAuth,
} from '../lib/auth-store.ts';
import { approveCliDevice, type CliAuthError } from '../lib/pro-tokens-api.ts';
import '../route-utilities/cli.css';

export function CliCodeForm({
  email,
  code,
  busy,
  error,
  success,
  onCode,
  onSubmit,
}: {
  email: string;
  code: string;
  busy: boolean;
  error: CliAuthError | null;
  success: boolean;
  onCode: (value: string) => void;
  onSubmit: () => void;
}) {
  const { t } = useI18n();
  const copy = t.account.cliAuth;
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy && !success) onSubmit();
      }}
    >
      <TextField
        isRequired
        name="code"
        value={code}
        onChange={onCode}
        isDisabled={busy || success}
      >
        <Label>{copy.codeLabel}</Label>
        <Input
          autoComplete="one-time-code"
          placeholder={copy.codePlaceholder}
          spellCheck={false}
        />
      </TextField>
      {error ? (
        <p role="alert" className="text-sm text-danger-soft-foreground">
          {copy.errors[error]}
        </p>
      ) : null}
      {success ? (
        <p className="text-sm">{copy.success}</p>
      ) : (
        <p className="text-sm wrap-anywhere">
          {formatMessage(copy.grant, { email })}
        </p>
      )}
      {success ? null : (
        <LoadingButton
          type="submit"
          busy={busy}
          label={copy.submit}
          statusLabel={copy.submitting}
          onPress={onSubmit}
        />
      )}
    </form>
  );
}

function authError(error: unknown): CliAuthError {
  if (error instanceof Error) {
    if (error.message === 'invalid') return 'invalid';
    if (error.message === 'expired') return 'expired';
    if (error.message === 'used') return 'used';
  }
  return 'network';
}

export function CliPage() {
  const search = useSearch();
  const prefilled = new URLSearchParams(search).get('code') ?? '';
  const [code, setCode] = useState(prefilled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CliAuthError | null>(null);
  const [success, setSuccess] = useState(false);
  const { t } = useI18n();
  const copy = t.account.cliAuth;
  const auth = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot
  );
  if (auth.status === 'loading')
    return (
      <div className="site-container flex min-h-64 items-center justify-center py-12">
        <LoadingIcon size="md" label={copy.loadingAccount} />
      </div>
    );
  if (!auth.user) {
    const next = '/cli' + (search ? '?' + search : '');
    return <Redirect to={'/login?next=' + encodeURIComponent(next)} />;
  }
  async function submit() {
    if (busy || success) return;
    setError(null);
    setBusy(true);
    try {
      await approveCliDevice(code);
      setSuccess(true);
    } catch (caught) {
      setError(authError(caught));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="site-container flex justify-center py-12 sm:py-20">
      <Seo title={copy.seoTitle} description={copy.seoDescription} noindex />
      <section className="w-full max-w-sm">
        <header className="mb-7">
          <h1 className="text-2xl font-semibold tracking-tight">
            {copy.title}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {prefilled ? copy.check : copy.body}
          </p>
        </header>
        <CliCodeForm
          email={auth.user.email}
          code={code}
          busy={busy}
          error={error}
          success={success}
          onCode={setCode}
          onSubmit={() => void submit()}
        />
      </section>
    </div>
  );
}
