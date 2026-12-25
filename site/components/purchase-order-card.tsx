import { Download } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '../i18n/provider.tsx';
import type { Purchase } from '../lib/account-api.ts';
import type { Offer } from '../lib/offer.ts';
import {
  formatAmount,
  orderNumber,
  refundWindowMs,
} from '../lib/order-format.ts';
import { proOffer } from '../lib/pro-sale.ts';
import { InlineText } from './inline-text.tsx';
import { LoadingButton } from './loading-button.tsx';
import { PurchaseButton } from './purchase-button.tsx';

type StatusNoteKey = 'refunded' | 'disputed' | 'review' | 'pending' | 'failed';

const support = 'support@tszones.com';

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
    status === 'pending' ||
    status === 'failed'
  )
    return status;
  return null;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-sm text-foreground">{children}</dd>
    </div>
  );
}

/** Terms, section 6: by email, within 14 days, without a reason. */
function RefundLink({ order }: { order: Purchase }) {
  const copy = useI18n().t.account.purchasesPage;
  const bought = Date.parse(order.createdAt);
  if (!(Date.now() - bought < refundWindowMs)) return null;
  const subject = `${copy.refundSubject} ${orderNumber(order.orderId)}`;
  return (
    <a
      href={`mailto:${support}?subject=${encodeURIComponent(subject)}`}
      className="inline-flex min-h-11 items-center text-sm text-foreground underline underline-offset-4 sm:min-h-9"
    >
      {copy.askRefund}
    </a>
  );
}

function OrderFacts({ order, unpaid }: { order: Purchase; unpaid: boolean }) {
  const { locale, t } = useI18n();
  const copy = t.account.purchasesPage;
  return (
    <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
      <Fact label={unpaid ? copy.price : copy.amount}>
        <span className="font-semibold tabular-nums">
          {formatAmount(order.paidCents ?? order.cents, order.currency, locale)}
        </span>
      </Fact>
      {order.createdAt ? (
        <Fact label={copy.purchaseDate}>
          <time dateTime={order.createdAt}>
            {formatDate(order.createdAt, locale)}
          </time>
        </Fact>
      ) : null}
      <Fact label={copy.orderNumber}>
        <span className="tabular-nums">{orderNumber(order.orderId)}</span>
      </Fact>
    </dl>
  );
}

export function OrderCard({
  order,
  busy,
  confirming = false,
  onSale = proOffer,
  onDownload,
}: {
  order: Purchase;
  busy: boolean;
  /** The buyer has just paid, so nothing asks for a payment. */
  confirming?: boolean;
  onSale?: Offer | null;
  onDownload: (orderId: string) => void;
}) {
  const { t } = useI18n();
  const copy = t.account.purchasesPage;
  const noteKey = statusNoteKey(order.status);
  const note = noteKey ? copy.statusNotes[noteKey] : '';
  const statusLabel = confirming
    ? copy.status.confirming
    : (copy.status[order.status as keyof typeof copy.status] ?? order.status);
  const unpaid = order.status === 'pending' || order.status === 'failed';
  const payable = unpaid && !confirming && order.terms === onSale?.terms;
  return (
    <li className="rounded-xl border border-separator bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <h2 className="min-w-0 text-lg font-semibold">
          {order.name ?? copy.productName}
        </h2>
        <p className="text-sm font-medium text-foreground">{statusLabel}</p>
      </div>
      <OrderFacts order={order} unpaid={unpaid} />
      {note && !confirming ? (
        <p className="mt-4 text-sm leading-6 text-foreground">
          <InlineText
            text={note}
            linkClassName="text-foreground underline underline-offset-4"
          />
        </p>
      ) : null}
      {payable ? (
        <div className="mt-5">
          <PurchaseButton label={copy.continuePayment} size="sm" resume />
        </div>
      ) : null}
      {order.status === 'available' ? (
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
          <LoadingButton
            busy={busy}
            disabled={busy}
            size="sm"
            variant="primary"
            className="gap-2"
            label={copy.downloadArchive}
            statusLabel={copy.preparingDownload}
            icon={<Download aria-hidden="true" className="size-4" />}
            onPress={() => onDownload(order.orderId)}
          />
          <RefundLink order={order} />
        </div>
      ) : null}
    </li>
  );
}
