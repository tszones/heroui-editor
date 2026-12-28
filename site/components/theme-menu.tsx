import { Popover } from '@heroui/react';
import type { RefObject } from 'react';

import { useI18n } from '../i18n/provider.tsx';
import { ThemeSettings } from './theme-settings.tsx';

/**
 * The theme popover loads when the trigger opens or is hovered, keeping the
 * overlay stack out of every page's first download.
 */
export function ThemeMenu({
  isOpen,
  onOpenChange,
  triggerRef,
  onNavigate,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  triggerRef: RefObject<HTMLElement | null>;
  onNavigate?: () => void;
}) {
  const { t } = useI18n();
  return (
    <Popover isOpen={isOpen} onOpenChange={onOpenChange}>
      <Popover.Content
        triggerRef={triggerRef as RefObject<Element | null>}
        placement="bottom end"
        offset={8}
        crossOffset={10}
        className="theme-popover"
      >
        <Popover.Dialog
          aria-label={t.theme.designTheme}
          className="theme-dialog"
        >
          <ThemeSettings onNavigate={() => {
            onOpenChange(false);
            onNavigate?.();
          }} />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
