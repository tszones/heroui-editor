import { CalendarDays, LayoutDashboard, Users } from 'lucide-react';
import { useI18n } from '../i18n/provider.tsx';
import { ADMIN_SECTIONS, type AdminSection } from '../lib/admin-overview.ts';
import { cn } from '../lib/cn.ts';

const SECTION_ICONS = {
  overview: LayoutDashboard,
  users: Users,
  registrations: CalendarDays,
} as const;

export function AdminSectionLinks({
  section,
  layout,
}: {
  section: AdminSection;
  layout: 'sidebar' | 'tabs';
}) {
  const { t } = useI18n();
  const copy = t.account.admin;
  const tabs = layout === 'tabs';
  return (
    <nav
      aria-label={copy.navLabel}
      data-admin-nav={layout}
      className={
        tabs
          ? 'flex max-w-full gap-1 overflow-x-auto lg:hidden'
          : 'mt-4 hidden flex-col gap-1 lg:flex'
      }
    >
      {ADMIN_SECTIONS.map((id) => {
        const Icon = SECTION_ICONS[id];
        const current = section === id;
        return (
          <a
            key={id}
            href={`#${id}`}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm',
              current
                ? 'bg-accent text-accent-foreground'
                : 'text-foreground hover:bg-surface-secondary'
            )}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            {copy.nav[id]}
          </a>
        );
      })}
    </nav>
  );
}
