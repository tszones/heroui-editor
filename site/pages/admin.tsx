import { useCallback, useSyncExternalStore } from 'react';
import { Redirect } from 'wouter';
import { AdminShell } from '../components/admin-shell.tsx';
import { AdminStatus } from '../components/admin-status.tsx';
import { localizePath } from '../i18n/config.ts';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import {
  type AdminSection,
  adminSectionFromHash,
} from '../lib/admin-overview.ts';
import {
  type AdminStatsState,
  getAdminStatsServerSnapshot,
  getAdminStatsSnapshot,
  retryAdminStats,
  subscribeAdminStats,
} from '../lib/admin-stats-store.ts';
import '../route-utilities/admin.css';

function subscribeAdminSection(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

function getAdminSectionSnapshot() {
  return adminSectionFromHash(window.location.hash);
}

function getAdminSectionServerSnapshot(): AdminSection {
  return 'overview';
}

export function AdminStatsView({
  state,
  onRetry,
  section = 'overview',
  nowMs = Date.now(),
}: {
  state: AdminStatsState;
  onRetry: () => void;
  section?: AdminSection;
  nowMs?: number;
}) {
  const { t } = useI18n();
  const copy = t.account.admin;
  if (state.status === 'redirect')
    return <Redirect to={'~' + state.url} replace />;
  return (
    <>
      <Seo title={copy.seoTitle} description={copy.seoDescription} noindex />
      <AdminShell section={section}>
        <AdminStatus
          state={state}
          onRetry={onRetry}
          section={section}
          nowMs={nowMs}
        />
      </AdminShell>
    </>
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
  const section = useSyncExternalStore(
    subscribeAdminSection,
    getAdminSectionSnapshot,
    getAdminSectionServerSnapshot
  );
  const onRetry = useCallback(
    () => retryAdminStats(locale, returnPath),
    [locale, returnPath]
  );
  return <AdminStatsView state={state} onRetry={onRetry} section={section} />;
}
