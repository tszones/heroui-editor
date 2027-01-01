import { Drawer } from '@heroui/react';
import { useLayoutEffect, useRef } from 'react';
import { Link } from 'wouter';

import { useMessages } from '../i18n/provider.tsx';
import { HeaderLinks } from './header-links.tsx';
import { LanguageSwitcher } from './language-switcher.tsx';
import { isCurrentNav, type SiteNavItem } from './site-nav.ts';
import { SiteBrand } from './site-brand.tsx';
import { ThemeSwitcher } from './theme-toggle.tsx';

/** The mobile site menu loads the first time its trigger opens. */
export function SiteMenuDrawer({
  isOpen,
  onOpenChange,
  current,
  navigation,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  current: string;
  navigation: SiteNavItem[];
}) {
  const t = useMessages();
  const returningFocus = useRef(false);
  useLayoutEffect(() => {
    if (!isOpen) {
      returningFocus.current = false;
      return;
    }
    // The menu disappears before focus returns to its trigger. During this
    // gap Escape targets the body and never bubbles through the drawer.
    const done = () => { returningFocus.current = false; };
    function escape(event: KeyboardEvent) {
      if (!returningFocus.current || event.key !== 'Escape' || event.repeat ||
          event.isComposing || event.defaultPrevented || event.target !== document.body ||
          document.activeElement !== document.body) return;
      done();
      event.preventDefault();
      onOpenChange(false);
    }
    document.addEventListener('focusin', done);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('focusin', done);
      document.removeEventListener('keydown', escape);
    };
  }, [isOpen, onOpenChange]);
  return (
    <Drawer isOpen={isOpen} onOpenChange={onOpenChange}>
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
                  aria-current={isCurrentNav(current, href) ? 'page' : undefined}
                  onClick={() => onOpenChange(false)}
                  className="docs-nav-row"
                >
                  {label}
                </Link>
              ))}
            </nav>
            <div className="site-drawer-tools flex flex-wrap items-center gap-2 p-2">
              <LanguageSwitcher onDismiss={() => { returningFocus.current = true; }} />
              <ThemeSwitcher
                className="site-drawer-theme-trigger"
                onNavigate={() => onOpenChange(false)}
              />
              <HeaderLinks />
            </div>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
}
