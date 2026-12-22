import { Button, buttonVariants, Tabs } from '@heroui/react';
import { useCallback, useSyncExternalStore } from 'react';
import { Link, Redirect } from 'wouter';
import { LoadingIcon } from '../components/loading-icon.tsx';
import { ProAccessSection } from '../components/pro-access.tsx';
import { OrderCard } from '../components/purchase-order-card.tsx';
import { TabListContainer } from '../components/tab-list-container.tsx';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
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

export { OrderCard } from '../components/purchase-order-card.tsx';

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
        <p className="mt-2 break-all text-sm text-foreground">
          {formatMessage(copy.ordersFor, { email: auth.user.email })}
        </p>
      </header>
      <Tabs
        defaultSelectedKey="orders"
        className="min-w-0 w-full"
        variant="secondary"
      >
        <TabListContainer>
          <Tabs.List aria-label={copy.title}>
            <Tabs.Tab id="orders" className="text-foreground">
              {copy.ordersTab}
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="access" className="text-foreground">
              {copy.accessTab}
              <Tabs.Indicator />
            </Tabs.Tab>
          </Tabs.List>
        </TabListContainer>
        <Tabs.Panel
          id="orders"
          shouldForceMount
          className="pt-6 data-[inert=true]:hidden"
        >
          <PurchaseList userId={auth.user.id} />
        </Tabs.Panel>
        <Tabs.Panel
          id="access"
          shouldForceMount
          className="pt-6 data-[inert=true]:hidden"
        >
          <ProAccessSection userId={auth.user.id} />
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}
