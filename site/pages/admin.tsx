import { Button, Table } from '@heroui/react';
import { useCallback, useSyncExternalStore } from 'react';
import { Redirect } from 'wouter';
import { AdminUsersTable } from '../components/admin-users-table.tsx';
import { LoadingIcon } from '../components/loading-icon.tsx';
import { localizePath } from '../i18n/config.ts';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import type { RegistrationStats } from '../lib/admin-api.ts';
import {
  type AdminStatsState,
  getAdminStatsServerSnapshot,
  getAdminStatsSnapshot,
  retryAdminStats,
  subscribeAdminStats,
} from '../lib/admin-stats-store.ts';

export function AdminStatsTable({ stats }: { stats: RegistrationStats }) {
  const { t } = useI18n();
  const copy = t.account.admin;
  const max = stats.days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return (
    <Table variant="secondary">
      <Table.ScrollContainer>
        <Table.Content aria-label={copy.tableLabel} className="min-w-[280px]">
          <Table.Header>
            <Table.Column isRowHeader>{copy.date}</Table.Column>
            <Table.Column className="text-right">{copy.newUsers}</Table.Column>
          </Table.Header>
          <Table.Body>
            {stats.days.map((day) => {
              const width = max > 0 ? Math.round((day.count / max) * 100) : 0;
              return (
                <Table.Row key={day.date} id={day.date}>
                  <Table.Cell className="tabular-nums">{day.date}</Table.Cell>
                  <Table.Cell>
                    <div className="flex items-center justify-end gap-3">
                      <span className="tabular-nums">{day.count}</span>
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-16 overflow-hidden rounded-full bg-separator sm:w-32"
                      >
                        <span
                          className="block h-full rounded-full bg-accent"
                          style={{ width: `${width}%` }}
                        />
                      </span>
                    </div>
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}

export function AdminStatsView({
  state,
  onRetry,
}: {
  state: AdminStatsState;
  onRetry: () => void;
}) {
  const { t } = useI18n();
  const copy = t.account.admin;
  if (state.status === 'redirect')
    return <Redirect to={'~' + state.url} replace />;
  return (
    <div className="site-container max-w-5xl py-10 sm:py-14">
      <Seo title={copy.seoTitle} description={copy.seoDescription} noindex />
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {copy.title}
        </h1>
        {state.status === 'ready' ? (
          <p className="mt-2 text-sm text-muted">
            {formatMessage(copy.totalValue, { count: state.stats.total })}
          </p>
        ) : null}
      </header>
      {state.status === 'loading' ? (
        <div className="flex min-h-48 items-center justify-center py-8">
          <LoadingIcon size="md" label={copy.loading} />
        </div>
      ) : null}
      {state.status === 'forbidden' ? (
        <p
          role="alert"
          className="rounded-2xl border border-separator bg-surface p-6 text-sm text-muted"
        >
          {copy.forbidden}
        </p>
      ) : null}
      {state.status === 'error' ? (
        <div className="rounded-2xl border border-separator bg-surface p-6">
          <p role="alert" className="text-sm text-[var(--danger)]">
            {copy.error}
          </p>
          <Button
            className="mt-4"
            size="sm"
            variant="secondary"
            onPress={onRetry}
          >
            {copy.tryAgain}
          </Button>
        </div>
      ) : null}
      {state.status === 'ready' ? (
        <>
          <AdminStatsTable stats={state.stats} />
          <AdminUsersTable userList={state.userList} />
        </>
      ) : null}
    </div>
  );
}

export function AdminPage() {
  const { locale, path } = useI18n();
  const returnPath = localizePath(locale, path);
  const subscribe = useCallback(
    (listener: () => void) => subscribeAdminStats(listener, locale, returnPath),
    [locale, returnPath]
  );
  const state = useSyncExternalStore(
    subscribe,
    getAdminStatsSnapshot,
    getAdminStatsServerSnapshot
  );
  const onRetry = useCallback(
    () => retryAdminStats(locale, returnPath),
    [locale, returnPath]
  );
  return <AdminStatsView state={state} onRetry={onRetry} />;
}
