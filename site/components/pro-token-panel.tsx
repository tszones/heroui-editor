import { Input, Label, TextField } from '@heroui/react';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { proCliVersion } from '../lib/pro-cli.ts';
import type { ProToken, ProTokenError } from '../lib/pro-tokens-api.ts';
import { CommandLine } from './command-line.tsx';
import { CopyButton } from './copy-button.tsx';
import { InlineText } from './inline-text.tsx';
import { LoadingButton } from './loading-button.tsx';
import { LoadingIcon } from './loading-icon.tsx';
import { ProTokenList } from './pro-token-list.tsx';
import { proCommands } from './purchase-notice.tsx';

function formatDate(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function ProCommands() {
  const { steps } = useI18n().t.account.proAccess;
  return (
    <div className="mt-4 space-y-2">
      {proCommands.map((command) => (
        <CommandLine key={command} command={command} />
      ))}
      <ul className="list-disc space-y-1 ps-5 pt-2 text-sm leading-6 text-muted">
        {steps.map((step) => (
          <li key={step}>
            <InlineText
              text={formatMessage(step, { version: proCliVersion })}
              linkClassName="text-foreground underline underline-offset-4"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProTokenCreator({
  name,
  busy,
  revealed,
  onName,
  onCreate,
}: {
  name: string;
  busy: boolean;
  revealed: string | null;
  onName: (value: string) => void;
  onCreate: () => void;
}) {
  const { t } = useI18n();
  const copy = t.account.proAccess;
  return (
    <>
      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) onCreate();
        }}
      >
        <TextField
          name="token-name"
          value={name}
          onChange={onName}
          className="min-w-0 flex-1"
        >
          <Label>{copy.nameLabel}</Label>
          <Input placeholder={copy.namePlaceholder} maxLength={64} />
        </TextField>
        <LoadingButton
          type="submit"
          busy={busy}
          size="sm"
          variant="primary"
          label={copy.create}
          statusLabel={copy.creating}
          onPress={onCreate}
        />
      </form>
      {revealed ? (
        <div className="mt-4 rounded-xl border border-separator bg-surface px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <code className="min-w-0 font-mono text-sm break-all">
              {revealed}
            </code>
            <CopyButton
              value={revealed}
              label={copy.copyToken}
              ariaLabel={copy.copyToken}
              isIconOnly
            />
          </div>
        </div>
      ) : null}
    </>
  );
}

export function ProAccessPanel({
  licenseKnown,
  licensedUntil,
  tokens,
  tokenError,
  revealed,
  name,
  busy,
  onName,
  onCreate,
  onRevoke,
}: {
  licenseKnown: boolean;
  licensedUntil: string | null;
  tokens: ProToken[] | null;
  tokenError: Exclude<ProTokenError, 'network'> | null;
  revealed: string | null;
  name: string;
  busy: boolean;
  onName: (value: string) => void;
  onCreate: () => void;
  onRevoke: (id: string) => void;
}) {
  const { locale, t } = useI18n();
  const copy = t.account.proAccess;
  const license = licensedUntil
    ? formatMessage(copy.licensed, { date: formatDate(licensedUntil, locale) })
    : copy.unlicensed;
  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="text-lg font-semibold">{copy.title}</h2>
        {licenseKnown ? (
          <p className="text-sm text-foreground">{license}</p>
        ) : null}
      </div>
      <ProCommands />
      <div className="mt-8 border-t border-separator pt-6">
        <h3 className="text-lg font-semibold">{copy.tokenTitle}</h3>
        <p className="mt-1 text-sm text-foreground">{copy.tokenHint}</p>
        <ProTokenCreator
          name={name}
          busy={busy}
          revealed={revealed}
          onName={onName}
          onCreate={onCreate}
        />
        {tokenError ? (
          <p role="alert" className="mt-3 text-sm text-danger-soft-foreground">
            {copy.errors[tokenError]}
          </p>
        ) : null}
        {tokens === null ? (
          <div className="flex min-h-24 items-center justify-center py-6">
            <LoadingIcon size="sm" label={copy.loading} />
          </div>
        ) : tokenError ? null : (
          <ProTokenList tokens={tokens} onRevoke={onRevoke} />
        )}
      </div>
    </section>
  );
}
