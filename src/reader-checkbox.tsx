import type { ReactNode } from 'react';
import { emptyCheckboxBorder } from './block-classes.ts';
import { cn } from './cn.ts';

/**
 * HeroUI's checkbox markup with a native, disabled input. The component itself
 * needs React Aria in the browser; the classes do not.
 */
export function StaticCheckbox({
  checked,
  children,
}: {
  checked: boolean;
  children?: ReactNode;
}) {
  const Content = children ? 'label' : 'span';
  return (
    <span
      data-slot="checkbox"
      className="checkbox checkbox--primary"
      data-selected={checked || undefined}
      data-disabled
    >
      <Content data-slot="checkbox-content" className="checkbox__content">
        <input
          type="checkbox"
          className="sr-only"
          disabled
          defaultChecked={checked}
        />
        <span
          data-slot="checkbox-control"
          className={cn('checkbox__control', !checked && emptyCheckboxBorder)}
        >
          <span
            aria-hidden="true"
            data-slot="checkbox-indicator"
            className="checkbox__indicator"
          >
            {checked ? (
              <svg
                aria-hidden="true"
                data-slot="checkbox-default-indicator--checkmark"
                fill="none"
                stroke="currentColor"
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
