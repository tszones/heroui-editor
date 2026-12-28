/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Drawer } from '@heroui/react';
import { Menu } from 'lucide-react';
import { useState } from 'react';

import { useMessages } from '../../i18n/provider.tsx';
import { LibrarySwitch } from '../library-switch.tsx';
import { HeaderLinks } from '../header-links.tsx';
import { LanguageSwitcher } from '../language-switcher.tsx';
import { SiteBrand } from '../site-brand.tsx';
import { ThemeModeButton } from '../theme-mode-button.tsx';
import { ThemeSwitcher } from '../theme-toggle.tsx';
import { DocsSearch } from './search.tsx';
import { DocsSidebar } from './sidebar.tsx';

export function DocsMobileBar({
  currentSlug,
  currentTemplate,
  examples = false,
  exampleSlug,
}: {
  currentSlug?: string;
  currentTemplate?: string;
  examples?: boolean;
  exampleSlug?: string;
}) {
  const [isOpen, setOpen] = useState(false);
  const t = useMessages();

  return (
    <header className="docs-mobile-bar">
      <SiteBrand />
      <LibrarySwitch />
      <div className="docs-mobile-actions">
        <DocsSearch />
        <HeaderLinks />

        <Drawer isOpen={isOpen} onOpenChange={setOpen}>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={t.mobileBar.openMenu}
            className="docs-pill docs-icon-button"
          >
            <Menu aria-hidden="true" />
          </Button>
          <Drawer.Backdrop className="docs-drawer-backdrop">
            <Drawer.Content placement="right">
              <Drawer.Dialog
                aria-label={t.mobileBar.menu}
                className="docs-drawer"
              >
                <Drawer.CloseTrigger
                  aria-label={t.mobileBar.closeMenu}
                  className="docs-pill docs-icon-button docs-drawer-close"
                />
                <DocsSidebar
                  currentSlug={currentSlug}
                  currentTemplate={currentTemplate}
                  examples={examples}
                  exampleSlug={exampleSlug}
                  onNavigate={() => setOpen(false)}
                />
                <div className="docs-drawer-footer">
                  <HeaderLinks />
                  <LanguageSwitcher />
                  <ThemeModeButton />
                  <ThemeSwitcher
                    className="docs-drawer-theme-trigger"
                    onNavigate={() => setOpen(false)}
                  />
                </div>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
      </div>
    </header>
  );
}
