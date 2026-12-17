import { Button } from '@heroui/react';
import type { ReactNode } from 'react';
import {
  LoadingIcon,
  LoadingStatus,
  useBusyButtonRef,
} from './loading-icon.tsx';

interface LoadingButtonProps {
  busy: boolean;
  disabled?: boolean;
  label: string;
  statusLabel: string;
  icon?: ReactNode;
  type?: 'button' | 'submit';
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'secondary' | 'ghost';
  className?: string;
  onPress?: () => void;
}

/** HeroUI Button with a stable label and an inline loading spinner. */
export function LoadingButton({
  busy,
  disabled = false,
  label,
  statusLabel,
  icon,
  type = 'button',
  fullWidth,
  size,
  variant = 'primary',
  className,
  onPress,
}: LoadingButtonProps) {
  const busyRef = useBusyButtonRef(busy);
  return (
    <>
      <Button
        ref={busyRef}
        type={type}
        fullWidth={fullWidth}
        size={size}
        variant={variant}
        className={className}
        isDisabled={disabled || busy}
        data-busy={busy || undefined}
        onPress={onPress}
      >
        {busy ? (
          <LoadingIcon decorative size="sm" color="current" />
        ) : (
          (icon ?? null)
        )}
        <span>{label}</span>
      </Button>
      {busy ? <LoadingStatus label={statusLabel} /> : null}
    </>
  );
}
