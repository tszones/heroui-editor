import { Button } from '@heroui/react';
import { Menu } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useMessages } from '../i18n/provider.tsx';
import { offerOnSale } from '../lib/offer.ts';
import { loadPart } from '../lib/stale-build.ts';
import { useScrolled } from '../lib/use-scrolled.ts';
import { LibrarySwitch } from './library-switch.tsx';
import { AccountMenu } from './account-menu.tsx';
import { DocsSearch } from './docs/search.tsx';
import { HeaderLinks } from './header-links.tsx';
import { LanguageSwitcher } from './language-switcher.tsx';
import { isCurrentNav, type SiteNavItem } from './site-nav.ts';
import { SiteBrand } from './site-brand.tsx';
import { ThemeSwitcher } from './theme-toggle.tsx';

const SiteMenuDrawer = lazy(async () => ({
  default: (await loadPart(() => import('./site-menu-drawer.tsx')))
    .SiteMenuDrawer,
}));

function prefetchMenu() {
  void import('./site-menu-drawer.tsx');
}

function useNavigation(): SiteNavItem[] {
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
  const [activated, setActivated] = useState(false);
  const [location] = useLocation();
  const t = useMessages();
  const navigation = useNavigation();
  const changeOpen = (open: boolean) => {
    setOpen(open);
    if (open) setActivated(true);
  };
  return (
    <>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={t.header.openMenu}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="site-header-icon-button site-menu-trigger"
        onPress={() => changeOpen(true)}
        onPointerEnter={prefetchMenu}
        onPointerDown={prefetchMenu}
        onFocus={prefetchMenu}
      >
        <Menu aria-hidden="true" className="size-4" />
      </Button>
      {activated ? (
        <Suspense fallback={null}>
          <SiteMenuDrawer
            isOpen={isOpen}
            onOpenChange={changeOpen}
            current={location}
            navigation={navigation}
          />
        </Suspense>
      ) : null}
    </>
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
        <LibrarySwitch />
        <nav aria-label={t.header.mainNav} className="site-nav">
          {navigation.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isCurrentNav(location, href) ? 'page' : undefined}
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
          {/* A history traversal also disposes the old route's focus scope. */}
          <SiteMenu key={location} />
        </div>
      </div>
    </header>
  );
}
