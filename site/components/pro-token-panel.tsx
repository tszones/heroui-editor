import { Input, Label, TextField } from '@heroui/react';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import type { ProToken, ProTokenError } from '../lib/pro-tokens-api.ts';
import { CommandLine } from './command-line.tsx';
import { CopyButton } from './copy-button.tsx';
import { LoadingButton } from './loading-button.tsx';
import { LoadingIcon } from './loading-icon.tsx';

const commands = [
  'bunx heroui-editor-pro login',
  'bunx heroui-editor-pro install',
  'npx heroui-editor-pro install',
  'pnpm dlx heroui-editor-pro install',
];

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
  return (
    <div className="mt-4 space-y-2">
      {commands.map((command) => (
        <CommandLine key={command} command={command} />
      ))}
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
          variant="secondary"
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

function ProTokenList({
  tokens,
  onRevoke,
}: {
  tokens: ProToken[];
  onRevoke: (id: string) => void;
}) {
  const { locale, t } = useI18n();
  const copy = t.account.proAccess;
  if (!tokens.length)
    return <p className="mt-4 text-sm text-muted">{copy.empty}</p>;
  return (
    <ul className="mt-4 space-y-3">
      {tokens.map((token) => (
        <li
          key={token.id}
          className="rounded-2xl border border-separator bg-surface px-4 py-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium break-words">{token.name}</p>
              <p className="mt-1 text-sm text-muted">
                {copy.kinds[token.kind]}
                {' · '}
                {formatMessage(copy.created, {
                  date: formatDate(token.createdAt, locale),
                })}
                {' · '}
                {token.lastUsedAt
                  ? formatMessage(copy.used, {
                      date: formatDate(token.lastUsedAt, locale),
                    })
                  : copy.never}
                {' · '}
                {token.revokedAt ? copy.status.revoked : copy.status.active}
              </p>
            </div>
            {token.revokedAt ? null : (
              <LoadingButton
                busy={false}
                size="sm"
                variant="ghost"
                label={copy.revoke}
                statusLabel={copy.revoke}
                onPress={() => onRevoke(token.id)}
              />
            )}
          </div>
        </li>
      ))}
    </ul>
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
    <section className="mb-10">
      <h2 className="text-lg font-medium">{copy.title}</h2>
      {licenseKnown ? (
        <p className="mt-1 text-sm text-muted">{license}</p>
      ) : null}
      <ProCommands />
      <div className="mt-8">
        <h3 className="font-medium">{copy.tokenTitle}</h3>
        <p className="mt-1 text-sm text-muted">{copy.tokenHint}</p>
        <ProTokenCreator
          name={name}
          busy={busy}
          revealed={revealed}
          onName={onName}
          onCreate={onCreate}
        />
        {tokenError ? (
          <p role="alert" className="mt-3 text-sm text-[var(--danger)]">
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
