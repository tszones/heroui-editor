import type { ReactNode } from 'react';
import { emptyCheckboxBorder } from './block-classes.ts';
import { cn } from './cn.ts';

/**
 * HeroUI's checkbox markup with a native, disabled input. The component itself
 * needs React Aria in the browser; the classes do not. As a `picture` it has no
 * input, because something else is the checkbox, and its tick is drawn in.
 */
export function StaticCheckbox({
  checked,
  children,
  disabled = true,
  picture = false,
}: {
  checked: boolean;
  children?: ReactNode;
  disabled?: boolean;
  picture?: boolean;
}) {
  const Content = children ? 'label' : 'span';
  return (
    <span
      data-slot="checkbox"
      className="checkbox checkbox--primary"
      data-selected={checked || undefined}
      data-disabled={disabled || undefined}
    >
      <Content data-slot="checkbox-content" className="checkbox__content">
        {picture ? null : (
          <input
            type="checkbox"
            className="sr-only"
            disabled
            defaultChecked={checked}
          />
        )}
        <span
          data-slot="checkbox-control"
          className={cn('checkbox__control', !checked && emptyCheckboxBorder)}
        >
          <span
            aria-hidden="true"
            data-slot="checkbox-indicator"
            className="checkbox__indicator"
          >
            {checked || picture ? (
              <svg
                aria-hidden="true"
                data-slot="checkbox-default-indicator--checkmark"
                fill="none"
                stroke="currentColor"
                {...(picture && {
                  strokeDasharray: 22,
                  strokeDashoffset: checked ? 44 : 66,
                })}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 17 18"
              >
                <polyline points="1 9 7 14 15 4" />
              </svg>
            ) : null}
          </span>
        </span>
        {children}
      </Content>
    </span>
  );
}

/** A poll's choice until its checkbox has loaded. */
export function PollOptionSpace({
  label,
  selected,
}: {
  label: string;
  selected: boolean;
}) {
  return (
    <StaticCheckbox checked={selected} disabled={false}>
      <span data-slot="label" className="label wrap-anywhere">
        {label}
      </span>
    </StaticCheckbox>
  );
}
