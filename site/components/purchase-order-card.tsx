import { Download } from 'lucide-react';
import { useI18n } from '../i18n/provider.tsx';
import type { Purchase } from '../lib/account-api.ts';
import { LoadingButton } from './loading-button.tsx';

type StatusNoteKey = 'refunded' | 'disputed' | 'review' | 'pending';

function formatAmount(cents: number, currency: string, locale: string) {
  const amount = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'symbol',
  }).format(cents / 100);
  const code = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
  })
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value;
  return code ? `${amount} ${code}` : amount;
}

function formatDate(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function statusNoteKey(status: string): StatusNoteKey | null {
  if (
    status === 'refunded' ||
    status === 'disputed' ||
    status === 'review' ||
    status === 'pending'
  )
    return status;
  return null;
}

export function OrderCard({
  order,
  busy,
  onDownload,
}: {
  order: Purchase;
  busy: boolean;
  onDownload: (orderId: string) => void;
}) {
  const { locale, t } = useI18n();
  const copy = t.account.purchasesPage;
  const noteKey = statusNoteKey(order.status);
  const note = noteKey ? copy.statusNotes[noteKey] : '';
  const statusLabel =
    copy.status[order.status as keyof typeof copy.status] ?? order.status;
  return (
    <li className="rounded-xl border border-separator bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <h2 className="min-w-0 text-lg font-semibold">
          {order.name ?? copy.productName}
        </h2>
        <p className="text-sm font-medium text-foreground">{statusLabel}</p>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-4">
        <div>
          <dt className="text-sm text-muted">{copy.amount}</dt>
          <dd className="mt-1 font-semibold tabular-nums">
            {formatAmount(order.cents, order.currency, locale)}
          </dd>
        </div>
        {order.createdAt ? (
          <div>
            <dt className="text-sm text-muted">{copy.purchaseDate}</dt>
            <dd className="mt-1 text-sm text-foreground">
              <time dateTime={order.createdAt}>
                {formatDate(order.createdAt, locale)}
              </time>
            </dd>
          </div>
        ) : null}
      </dl>
      {note ? (
        <p className="mt-4 text-sm leading-6 text-muted">{note}</p>
      ) : null}
      {order.status === 'available' ? (
        <LoadingButton
          busy={busy}
          disabled={busy}
          size="sm"
          variant="primary"
          className="mt-5 gap-2"
          label={copy.downloadArchive}
          statusLabel={copy.preparingDownload}
          icon={<Download aria-hidden="true" className="size-4" />}
          onPress={() => onDownload(order.orderId)}
        />
      ) : null}
    </li>
  );
}
