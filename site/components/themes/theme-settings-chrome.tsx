import { Button, Drawer } from '@heroui/react';
import { SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';

export function SettingsButton({
  className,
  controls,
  expanded,
  label,
  onPress,
}: {
  className: string;
  controls?: string;
  expanded?: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Button
      size="sm"
      variant="secondary"
      className={className}
      aria-expanded={expanded}
      aria-controls={controls}
      onPress={onPress}
    >
      <SlidersHorizontal aria-hidden="true" className="size-3.5" />
      {label}
    </Button>
  );
}

export function ThemeSettingsDrawer({
  label,
  closeLabel,
  open,
  onOpenChange,
  children,
}: {
  label: string;
  closeLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Drawer.Backdrop isOpen={open} onOpenChange={onOpenChange}>
      <Drawer.Content placement="right">
        <Drawer.Dialog aria-label={label} className="themes-drawer">
          <Drawer.CloseTrigger aria-label={closeLabel} />
          <Drawer.Body className="themes-drawer-body">
            {open ? children : null}
          </Drawer.Body>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
}
