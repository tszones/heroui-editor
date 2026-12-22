import { Button, Drawer } from '@heroui/react';
import { Menu } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useMessages } from '../i18n/provider.tsx';
import { offerOnSale } from '../lib/offer.ts';
import { useScrolled } from '../lib/use-scrolled.ts';
import { AccountMenu } from './account-menu.tsx';
import { DocsSearch } from './docs/search.tsx';
import { HeaderLinks } from './header-links.tsx';
import { LanguageSwitcher } from './language-switcher.tsx';
import { SiteBrand } from './site-brand.tsx';
import { ThemeSwitcher } from './theme-toggle.tsx';

function isCurrent(location: string, href: string) {
  return location === href || location.startsWith(href + '/');
}

function useNavigation() {
  const t = useMessages();
  return [
    { href: '/docs/introduction', label: t.header.nav.docs },
    { href: '/components', label: t.header.nav.components },
    { href: '/templates', label: t.header.nav.templates },
    { href: '/playground', label: t.header.nav.playground },
    ...(offerOnSale ? [{ href: '/pro', label: t.header.nav.pro }] : []),
    { href: '/pricing', label: t.header.nav.pricing },
  ];
}

function SiteMenu() {
  const [isOpen, setOpen] = useState(false);
  const [location] = useLocation();
  const t = useMessages();
  const navigation = useNavigation();
  return (
    <Drawer isOpen={isOpen} onOpenChange={setOpen}>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={t.header.openMenu}
        className="site-header-icon-button site-menu-trigger"
      >
        <Menu aria-hidden="true" className="size-4" />
      </Button>
      <Drawer.Backdrop className="docs-drawer-backdrop">
        <Drawer.Content placement="right">
          <Drawer.Dialog aria-label={t.header.siteMenu} className="docs-drawer">
            <Drawer.CloseTrigger
              aria-label={t.header.closeMenu}
              className="docs-pill docs-icon-button docs-drawer-close"
            />
            <div className="docs-sidebar-header">
              <div className="docs-sidebar-brand">
                <SiteBrand />
              </div>
            </div>
            <nav
              aria-label={t.header.siteNav}
              className="flex flex-col gap-1 p-1 text-sm"
            >
              {navigation.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={isCurrent(location, href) ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  className="docs-nav-row"
                >
                  {label}
                </Link>
              ))}
            </nav>
            <div className="site-drawer-tools flex flex-wrap items-center gap-2 p-2">
              <LanguageSwitcher />
              <ThemeSwitcher className="site-drawer-theme-trigger" />
              <HeaderLinks />
            </div>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
}

export function SiteHeader() {
  const [location] = useLocation();
  const t = useMessages();
  const navigation = useNavigation();
  const scrolled = useScrolled();
  return (
    <header
      className="site-header sticky top-0 z-50"
      data-scrolled={scrolled ? 'true' : 'false'}
    >
      <div className={'site-header-inner' + (scrolled ? ' is-scrolled' : '')}>
        <SiteBrand className="site-header-brand" />
        <nav aria-label={t.header.mainNav} className="site-nav">
          {navigation.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isCurrent(location, href) ? 'page' : undefined}
              className="site-nav-link"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="site-header-actions">
          <DocsSearch />
          <div className="site-header-utilities">
            <HeaderLinks />
            <LanguageSwitcher />
            <ThemeSwitcher hideLabelOnMobile />
          </div>
          <AccountMenu />
          <SiteMenu />
        </div>
      </div>
    </header>
  );
}
