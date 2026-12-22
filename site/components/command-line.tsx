/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../THIRD_PARTY_NOTICES.md.
 */
import { useMessages } from '../i18n/provider.tsx';
import { cn } from '../lib/cn.ts';
import { CopyButton } from './copy-button.tsx';

export function CommandLine({
  command,
  className,
}: {
  command: string;
  className?: string;
}) {
  const t = useMessages();
  return (
    <div
      className={cn(
        'not-prose docs-command-line flex items-center justify-between gap-3 rounded-xl border border-[var(--docs-divider)] bg-[var(--docs-code-block)] px-4 py-3',
        className
      )}
    >
      <code className="min-w-0 wrap-anywhere font-mono text-sm whitespace-pre-wrap text-foreground">
        {command}
      </code>
      <CopyButton
        value={command}
        label={t.actions.copyCode}
        isIconOnly
        action="copy-install"
      />
    </div>
  );
}
