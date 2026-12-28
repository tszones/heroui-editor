/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Label, ListBox, Select } from '@heroui/react';
import { ArrowUpRight, BookOpen, LayoutGrid } from 'lucide-react';
import { Link, useLocation } from 'wouter';

import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import { SiteBrand } from '../site-brand.tsx';
import { SUBSCRIBE_URL } from '../subscribe-form.tsx';
import { DocsExamplesNav } from './examples-nav.tsx';
import { DocsNavList } from './nav-list.tsx';
import { DocsTemplatesNav } from './template-nav.tsx';

function SectionOption({
  id,
  label,
  icon: Icon,
}: {
  id: 'docs' | 'examples';
  label: string;
  icon: typeof BookOpen;
}) {
  return (
    <ListBox.Item id={id} textValue={label}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0 text-muted" />
      <Label>{label}</Label>
      <ListBox.ItemIndicator />
    </ListBox.Item>
  );
}

function DocsSectionMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  const [location, navigate] = useLocation();
  const section = location.startsWith('/examples') ? 'examples' : 'docs';
  const items = [
    {
      id: 'docs',
      label: t.shell.documentation,
      href: '/docs/introduction',
      icon: BookOpen,
    },
    {
      id: 'examples',
      label: t.shell.examples,
      href: '/examples',
      icon: LayoutGrid,
    },
  ] as const;
  const current = items.find((item) => item.id === section) ?? items[0];

  return (
    <Select
      aria-label={t.shell.sectionMenu}
      className="docs-section-select w-full"
      fullWidth
      value={section}
      onChange={(key) => {
        const next = items.find((item) => item.id === String(key));
        if (!next) return;
        if (next.id !== section) navigate(next.href);
        onNavigate?.();
      }}
    >
      <Select.Trigger aria-label={`${t.shell.sectionMenu}: ${current.label}`}>
        <Select.Value className="flex items-center gap-2" />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover placement="bottom start" offset={4}>
        <ListBox aria-label={t.shell.sectionMenu}>
          {items.map((item) => (
            <SectionOption
              key={item.id}
              id={item.id}
              label={item.label}
              icon={item.icon}
            />
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

function DocsSidebarHeader({
  currentSlug,
  onNavigate,
}: {
  currentSlug?: string;
  onNavigate?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="docs-sidebar-header">
      <div className="docs-sidebar-brand">
        <SiteBrand />
      </div>
      <DocsSectionMenu onNavigate={onNavigate} />
      <nav aria-label={t.shell.siteLabel} className="docs-site-links">
        <span className="docs-nav-group">{t.shell.browse}</span>
        <div className="docs-browse-links">
          <Link href="/templates" className="docs-nav-row" onClick={onNavigate}>
            {t.shell.templates}
          </Link>
          <Link
            href="/playground"
            className="docs-nav-row"
            onClick={onNavigate}
          >
            {t.shell.playground}
          </Link>
          <Link href="/pricing" className="docs-nav-row" onClick={onNavigate}>
            {t.shell.pricing}
          </Link>
          <a
            href={SUBSCRIBE_URL}
            target="_blank"
            rel="noreferrer"
            className="docs-nav-row"
            onClick={onNavigate}
            aria-label={formatMessage(t.footer.externalLabel, {
              label: t.subscribe.docsLink,
            })}
          >
            {t.subscribe.docsLink}
            <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </nav>
    </div>
  );
}

export function DocsSidebar({
  currentSlug,
  currentTemplate,
  examples = false,
  exampleSlug,
  onNavigate,
}: {
  currentSlug?: string;
  currentTemplate?: string;
  examples?: boolean;
  exampleSlug?: string;
  onNavigate?: () => void;
}) {
  const { t } = useI18n();

  return (
    <>
      <DocsSidebarHeader
        currentSlug={examples ? undefined : currentSlug}
        onNavigate={onNavigate}
      />
      <div className="docs-sidebar-viewport">
        <nav
          aria-label={examples ? t.shell.examples : t.shell.documentationMenu}
          data-section={examples ? 'examples' : 'docs'}
          className="docs-sidebar-nav"
        >
          {examples ? (
            <DocsExamplesNav
              currentExample={exampleSlug}
              onNavigate={onNavigate}
            />
          ) : (
            <>
              <DocsTemplatesNav
                currentTemplate={currentTemplate}
                onNavigate={onNavigate}
              />
              <DocsNavList currentSlug={currentSlug} onNavigate={onNavigate} />
            </>
          )}
        </nav>
      </div>
    </>
  );
}
