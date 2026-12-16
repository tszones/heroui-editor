/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Drawer } from '@heroui/react';
import { Menu } from 'lucide-react';
import { useState } from 'react';

import { SiteBrand } from '../site-brand.tsx';
import { ThemeToggle } from '../theme-toggle.tsx';
import { DocsSearch } from './search.tsx';
import { DocsSidebar } from './sidebar.tsx';

export function DocsMobileBar({ currentSlug }: { currentSlug: string }) {
  const [isOpen, setOpen] = useState(false);

  return (
    <header className="docs-mobile-bar">
      <SiteBrand />
      <div className="docs-mobile-actions">
        <DocsSearch />
        <Drawer isOpen={isOpen} onOpenChange={setOpen}>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label="Open documentation menu"
            className="docs-pill docs-icon-button"
          >
            <Menu aria-hidden="true" />
          </Button>
          <Drawer.Backdrop className="docs-drawer-backdrop">
            <Drawer.Content placement="right">
              <Drawer.Dialog
                aria-label="Documentation menu"
                className="docs-drawer"
              >
                <Drawer.CloseTrigger
                  aria-label="Close documentation menu"
                  className="docs-pill docs-icon-button docs-drawer-close"
                />
                <DocsSidebar
                  currentSlug={currentSlug}
                  onNavigate={() => setOpen(false)}
                />
                <div className="docs-drawer-footer">
                  <ThemeToggle className="docs-pill docs-icon-button" />
                </div>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
      </div>
    </header>
  );
}
