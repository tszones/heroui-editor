import { Button, ToggleButton, Tooltip } from '@heroui/react';
import type { ReactNode } from 'react';
import { cn } from './cn.ts';
import {
  type ShortcutId,
  ShortcutTip,
  shortcuts,
  useShortcut,
} from './shortcuts.tsx';

const controlClassName = 'size-8 min-w-8 rounded-md';

function shortcutOf(control: string): ShortcutId | undefined {
  const id = control === 'strike' ? 'strikethrough' : control;
  return id in shortcuts ? (id as ShortcutId) : undefined;
}

/** A toolbar button with its tooltip; a toggle when `isSelected` is given. */
export function EditorControl({
  children,
  className,
  control,
  isDisabled,
  isSelected,
  label,
  onHoverStart,
  onPress,
  tooltip,
}: {
  children?: ReactNode;
  className?: string;
  control: string;
  isDisabled: boolean;
  isSelected?: boolean;
  label: string;
  onHoverStart?: () => void;
  onPress: () => void;
  tooltip?: ReactNode;
}) {
  const { text, render } = useShortcut(shortcutOf(control));
  const shared = {
    render,
    'aria-label': label,
    className: cn(controlClassName, className),
    'data-editor-control': control,
    isDisabled,
    isIconOnly: true as const,
    onHoverStart,
    onPress,
    size: 'sm' as const,
    type: 'button' as const,
    variant: 'ghost' as const,
  };
  const button =
    isSelected === undefined ? (
      <Button {...shared}>{children}</Button>
    ) : (
      <ToggleButton {...shared} isSelected={isSelected}>
        {children}
      </ToggleButton>
    );
  return (
    <Tooltip delay={600}>
      {button}
      <Tooltip.Content>
        {tooltip ?? <ShortcutTip label={label} text={text} />}
      </Tooltip.Content>
    </Tooltip>
  );
}
