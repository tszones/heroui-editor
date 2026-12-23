import { Button } from '@heroui/react';
import { useI18n } from '../i18n/provider.tsx';
import type { AdminSection } from '../lib/admin-overview.ts';
import type { AdminStatsState } from '../lib/admin-stats-store.ts';
import { AdminReady } from './admin-ready.tsx';
import { LoadingIcon } from './loading-icon.tsx';

export function AdminStatus({
  state,
  onRetry,
  section,
  nowMs,
}: {
  state: Exclude<AdminStatsState, { status: 'redirect' }>;
  onRetry: () => void;
  section: AdminSection;
  nowMs: number;
}) {
  const { t } = useI18n();
  const copy = t.account.admin;
  if (state.status === 'loading') {
    return (
      <div className="flex min-h-48 items-center justify-center py-8">
        <LoadingIcon size="md" label={copy.loading} />
      </div>
    );
  }
  if (state.status === 'forbidden') {
    return (
      <p
        role="alert"
        className="rounded-2xl border border-separator bg-surface p-6 text-sm text-muted"
      >
        {copy.forbidden}
      </p>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="rounded-2xl border border-separator bg-surface p-6">
        <p role="alert" className="text-sm text-danger-soft-foreground">
          {copy.error}
        </p>
        <Button
          size="sm"
          variant="secondary"
          className="mt-4"
          onPress={onRetry}
        >
          {copy.tryAgain}
        </Button>
      </div>
    );
  }
  return (
    <AdminReady
      section={section}
      stats={state.stats}
      userList={state.userList}
      nowMs={nowMs}
    />
  );
}
