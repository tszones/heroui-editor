import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { useI18n } from '../i18n/provider.tsx';
import type { AdminSection } from '../lib/admin-overview.ts';
import { AdminSectionLinks } from './admin-nav.tsx';

function BackLink() {
  const { t } = useI18n();
  return (
    <Link href="/" className="inline-flex items-center text-sm text-muted">
      {t.account.admin.backToSite}
    </Link>
  );
}

export function AdminShell({
  section,
  children,
}: {
  section: AdminSection;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const copy = t.account.admin;
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[1280px] lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside
        data-admin-sidebar
        className="sticky top-20 hidden self-start border-separator px-4 py-8 lg:block lg:border-r"
      >
        <p className="px-3 text-sm font-semibold">{copy.title}</p>
        <AdminSectionLinks section={section} layout="sidebar" />
        <div className="mt-6 px-3">
          <BackLink />
        </div>
      </aside>
      <div className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 min-w-0 lg:hidden">
          <p className="text-sm font-semibold">{copy.title}</p>
          <div className="mt-3">
            <AdminSectionLinks section={section} layout="tabs" />
          </div>
          <div className="mt-3">
            <BackLink />
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
