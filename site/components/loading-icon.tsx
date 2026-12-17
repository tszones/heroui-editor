import { Spinner } from '@heroui/react';
import { useCallback } from 'react';

export type LoadingIconSize = 'sm' | 'md' | 'lg';
export type LoadingIconColor =
  | 'accent'
  | 'current'
  | 'danger'
  | 'success'
  | 'warning';

interface LoadingIconProps {
  size?: LoadingIconSize;
  color?: LoadingIconColor;
  /** Localized loading status for assistive technology. */
  label?: string;
  /** Hide the spinner when a parent control already exposes the status. */
  decorative?: boolean;
  className?: string;
}

/**
 * The site's single loading indicator. Only the HeroUI Spinner is visible;
 * screen readers receive a polite status with a visually hidden label.
 */
export function LoadingIcon({
  size = 'md',
  color = 'accent',
  label,
  decorative = false,
  className,
}: LoadingIconProps) {
  const spinner = (
    <Spinner
      aria-hidden="true"
      className={className}
      color={color}
      size={size}
    />
  );
  if (decorative || !label) return spinner;
  return (
    <output
      aria-live="polite"
      className="inline-flex items-center justify-center"
    >
      {spinner}
      <span className="sr-only">{label}</span>
    </output>
  );
}

/**
 * HeroUI Button filters unknown ARIA props, so set aria-busy on the rendered
 * button after commit while it is busy.
 */
export function useBusyButtonRef(busy: boolean) {
  return useCallback(
    (node: HTMLButtonElement | null) => {
      if (!node) return;
      if (busy) node.setAttribute('aria-busy', 'true');
      else node.removeAttribute('aria-busy');
    },
    [busy]
  );
}

/** Announce inline button progress without changing the button's visible label. */
export function LoadingStatus({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <output
      aria-live="polite"
      className={className ? `sr-only ${className}` : 'sr-only'}
    >
      {label}
    </output>
  );
}
