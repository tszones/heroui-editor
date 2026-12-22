import { formatMessage, useI18n } from '../i18n/provider.tsx';
import type { ProToken } from '../lib/pro-tokens-api.ts';
import { LoadingButton } from './loading-button.tsx';

function formatDate(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function ProTokenList({
  tokens,
  onRevoke,
}: {
  tokens: ProToken[];
  onRevoke: (id: string) => void;
}) {
  const { locale, t } = useI18n();
  const copy = t.account.proAccess;
  if (!tokens.length)
    return <p className="mt-5 text-sm text-foreground">{copy.empty}</p>;
  return (
    <ul className="mt-5 divide-y divide-separator border-t border-separator">
      {tokens.map((token) => (
        <li key={token.id} className="py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h4 className="font-medium wrap-anywhere">{token.name}</h4>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <span>{copy.kinds[token.kind]}</span>
                <span>
                  {token.revokedAt ? copy.status.revoked : copy.status.active}
                </span>
              </div>
            </div>
            {token.revokedAt ? null : (
              <LoadingButton
                busy={false}
                size="sm"
                variant="secondary"
                className="shrink-0"
                label={copy.revoke}
                statusLabel={copy.revoke}
                onPress={() => onRevoke(token.id)}
              />
            )}
          </div>
          <div className="mt-3 grid gap-x-6 gap-y-1 text-sm text-foreground sm:grid-cols-2">
            <p>
              {formatMessage(copy.created, {
                date: formatDate(token.createdAt, locale),
              })}
            </p>
            <p>
              {token.lastUsedAt
                ? formatMessage(copy.used, {
                    date: formatDate(token.lastUsedAt, locale),
                  })
                : copy.never}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
