import type { ReactNode } from 'react';
import { CopyButton } from '../copy-button.tsx';

export function ExportBlock({
  label,
  copyLabel,
  value,
  children,
}: {
  label: string;
  copyLabel: string;
  value: string;
  children?: ReactNode;
}) {
  return (
    <div className="playground-export-block">
      <div className="playground-export-head">
        <h3>{label}</h3>
        <div className="-mx-2 flex flex-wrap items-center">
          {children}
          <CopyButton value={value} label={copyLabel} action="copy-code" />
        </div>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: A fieldset cannot hold preformatted code. */}
      <pre
        className="playground-code"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: The keyboard has to reach long lines.
        tabIndex={0}
        role="group"
        aria-label={label}
      >
        <code>{value.trimEnd()}</code>
      </pre>
    </div>
  );
}
