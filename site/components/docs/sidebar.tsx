/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Dropdown, Label } from '@heroui/react';
import { BookOpen, Check, ChevronsUpDown, LayoutGrid } from 'lucide-react';
import { Link, useLocation } from 'wouter';

import { useI18n } from '../../i18n/provider.tsx';
import { SiteBrand } from '../site-brand.tsx';
import { DocsExamplesNav } from './examples-nav.tsx';
import { DocsNavList } from './nav-list.tsx';
import { DocsTemplatesNav } from './template-nav.tsx';

function SectionOption({
  id,
  label,
  icon: Icon,
  section,
}: {
  id: 'docs' | 'examples';
  label: string;
  icon: typeof BookOpen;
  section: string;
}) {
  return (
    <Dropdown.Item
      id={id}
      textValue={label}
      aria-current={id === section ? 'page' : undefined}
      className="group hover:bg-[var(--docs-item-hover)] data-[hovered=true]:bg-[var(--docs-item-hover)]"
    >
      <Icon aria-hidden="true" className="docs-section-item-icon" />
      <Label className="text-sm font-medium leading-[18px] text-foreground group-data-[selected=true]:text-[var(--foreground)]">
        {label}
      </Label>
      <Check
        aria-hidden="true"
        className="docs-section-check"
        style={{ visibility: id === section ? 'visible' : 'hidden' }}
      />
    </Dropdown.Item>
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
  const CurrentIcon = current.icon;

  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        className="docs-section-trigger [&>svg]:mx-0"
        aria-label={`${t.shell.sectionMenu}: ${current.label}`}
      >
        <CurrentIcon aria-hidden="true" className="docs-section-trigger-icon" />
        <span className="docs-section-trigger-label">{current.label}</span>
        <ChevronsUpDown
          aria-hidden="true"
          className="docs-section-trigger-chevron"
        />
      </Button>
      <Dropdown.Popover
        placement="bottom start"
        offset={4}
        className="docs-section-menu min-w-0"
      >
        <Dropdown.Menu
          selectionMode="single"
          selectedKeys={[section]}
          disallowEmptySelection
          aria-label={t.shell.sectionMenu}
          onAction={(key) => {
            const next = items.find((item) => item.id === String(key));
            if (!next) return;
            if (next.id !== section) navigate(next.href);
            onNavigate?.();
          }}
        >
          {items.map((item) => (
            <SectionOption
              key={item.id}
              id={item.id}
              label={item.label}
              icon={item.icon}
              section={section}
            />
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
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
          <Link
            href="/docs/ai-tools"
            aria-current={currentSlug === 'ai-tools' ? 'page' : undefined}
            className="docs-nav-row"
            onClick={onNavigate}
          >
            {t.shell.aiTools}
          </Link>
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
