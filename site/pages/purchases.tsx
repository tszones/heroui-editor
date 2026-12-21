import { Button, buttonVariants } from '@heroui/react';
import { Download } from 'lucide-react';
import { useCallback, useSyncExternalStore } from 'react';
import { Link, Redirect } from 'wouter';
import { LoadingButton } from '../components/loading-button.tsx';
import { LoadingIcon } from '../components/loading-icon.tsx';
import { ProAccessSection } from '../components/pro-access.tsx';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import type { Purchase } from '../lib/account-api.ts';
import {
  getAuthServerSnapshot,
  getAuthSnapshot,
  subscribeAuth,
} from '../lib/auth-store.ts';
import {
  downloadOrder,
  getPurchasesServerSnapshot,
  getPurchasesSnapshot,
  retryPurchases,
  subscribePurchases,
} from '../lib/purchases-store.ts';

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
    <li className="rounded-2xl border border-separator bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-medium">{copy.productName}</h2>
          <p className="mt-1 text-sm text-muted">
            {formatMessage(copy.version, { version: order.version })} ·{' '}
            {formatAmount(order.cents, order.currency, locale)}
            {order.createdAt ? ' · ' + formatDate(order.createdAt, locale) : ''}
          </p>
        </div>
        <p className="text-sm font-medium">{statusLabel}</p>
      </div>
      {note ? (
        <p className="mt-3 text-sm leading-6 text-muted">{note}</p>
      ) : null}
      {order.status === 'available' ? (
        <div className="mt-4">
          <LoadingButton
            busy={busy}
            disabled={busy}
            size="sm"
            variant="secondary"
            className="gap-2"
            label={copy.downloadArchive}
            statusLabel={copy.preparingDownload}
            icon={<Download aria-hidden="true" className="size-4" />}
            onPress={() => onDownload(order.orderId)}
          />
        </div>
      ) : null}
    </li>
  );
}

export function PurchaseList({ userId }: { userId: string }) {
  const { t } = useI18n();
  const copy = t.account.purchasesPage;
  const subscribe = useCallback(
    (listener: () => void) => subscribePurchases(listener, userId),
    [userId]
  );
  const snapshot = useSyncExternalStore(
    subscribe,
    getPurchasesSnapshot,
    getPurchasesServerSnapshot
  );
  const ownsSnapshot = snapshot.userId === userId;
  const loading =
    !ownsSnapshot ||
    snapshot.status === 'loading' ||
    snapshot.status === 'idle';
  if (loading)
    return (
      <div className="flex min-h-48 items-center justify-center py-8">
        <LoadingIcon size="md" label={copy.loading} />
      </div>
    );
  if (snapshot.status === 'error')
    return (
      <div className="rounded-2xl border border-separator bg-surface p-6">
        <p role="alert" className="text-sm text-[var(--danger)]">
          {t.account.errors[snapshot.error ?? 'purchasesLoadFailed']}
        </p>
        <Button
          className="mt-4"
          size="sm"
          variant="secondary"
          onPress={() => retryPurchases(userId)}
        >
          {copy.tryAgain}
        </Button>
      </div>
    );
  if (!snapshot.items.length)
    return (
      <div className="rounded-2xl border border-separator bg-surface p-6">
        <p className="font-medium">{copy.noPurchasesTitle}</p>
        <Link
          href="/pricing"
          className={
            buttonVariants({ size: 'sm', variant: 'secondary' }) + ' mt-4'
          }
        >
          {copy.viewPricing}
        </Link>
      </div>
    );
  return (
    <div className="space-y-3">
      {snapshot.downloadError ? (
        <p
          role="alert"
          className="rounded-lg border border-[var(--danger)]/35 px-3 py-2 text-sm text-[var(--danger)]"
        >
          {t.account.errors[snapshot.downloadError]}
        </p>
      ) : null}
      <ul className="space-y-3">
        {snapshot.items.map((order) => (
          <OrderCard
            key={order.orderId}
            order={order}
            busy={snapshot.busyOrderId === order.orderId}
            onDownload={(orderId) => void downloadOrder(orderId)}
          />
        ))}
      </ul>
    </div>
  );
}

export function PurchasesPage() {
  const { t } = useI18n();
  const copy = t.account.purchasesPage;
  const auth = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot
  );
  if (auth.status === 'loading')
    return (
      <div className="site-container flex min-h-64 items-center justify-center py-12 sm:py-16">
        <LoadingIcon size="md" label={copy.loadingAccount} />
      </div>
    );
  if (!auth.user) return <Redirect to="/login?next=%2Fpurchases" />;
  return (
    <div className="site-container max-w-3xl py-10 sm:py-14">
      <Seo title={copy.seoTitle} description={copy.seoDescription} noindex />
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {copy.title}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {formatMessage(copy.ordersFor, { email: auth.user.email })}
        </p>
      </header>
      <ProAccessSection userId={auth.user.id} />
      <PurchaseList userId={auth.user.id} />
    </div>
  );
}
