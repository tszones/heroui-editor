import { Button, ToggleButton, Tooltip } from '@heroui/react';
import type { LucideIcon } from 'lucide-react';
import type {
  ComponentPropsWithRef,
  ReactElement,
  ReactNode,
  Ref,
} from 'react';
import { cn } from './cn.ts';
import { type ShortcutId, ShortcutTip, useShortcut } from './shortcuts.tsx';

export interface IconButtonProps {
  /** Accessible name, and the tooltip unless `tooltip` says more. */
  label: string;
  icon?: LucideIcon;
  /** Instead of `icon`. */
  children?: ReactNode;
  className?: string;
  /** Adds the keys to the tooltip and tells a screen reader. */
  shortcut?: ShortcutId;
  tooltip?: ReactNode;
  /** Makes it a toggle. Leave out for an action that has no on and off. */
  isSelected?: boolean;
  isDisabled?: boolean;
  /** Filled, for a button whose menu or field has a value. */
  isFilled?: boolean;
  onPress: () => void;
  ref?: Ref<HTMLButtonElement>;
  render?: (props: ComponentPropsWithRef<'button'>) => ReactElement;
  'aria-haspopup'?: 'menu' | 'dialog';
  'aria-expanded'?: boolean;
  'data-editor-control'?: string;
}

/** No weight of its own, so any size or corner in `className` wins. */
const base = '[:where(&)]:size-8 [:where(&)]:min-w-8 [:where(&)]:rounded-md';

/** The square button of every toolbar, with its tooltip. */
export function IconButton({
  label,
  icon: Icon,
  children = Icon && <Icon aria-hidden="true" className="size-4" />,
  className,
  shortcut,
  tooltip,
  isSelected,
  isFilled,
  ...rest
}: IconButtonProps) {
  const { text, render } = useShortcut(shortcut);
  const shared = {
    render,
    ...rest,
    'aria-label': label,
    className: cn(base, className),
    isIconOnly: true as const,
    size: 'sm' as const,
    type: 'button' as const,
  };
  return (
    <Tooltip delay={600}>
      {isSelected === undefined ? (
        <Button {...shared} variant={isFilled ? 'secondary' : 'ghost'}>
          {children}
        </Button>
      ) : (
        <ToggleButton {...shared} variant="ghost" isSelected={isSelected}>
          {children}
        </ToggleButton>
      )}
      <Tooltip.Content>
        {tooltip ?? <ShortcutTip label={label} text={text} />}
      </Tooltip.Content>
    </Tooltip>
  );
}
