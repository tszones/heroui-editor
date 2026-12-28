import { Check, Copy } from 'lucide-react';
import { Button } from 'react-aria-components';
import { Link } from 'wouter';
import { useLibrary } from '../../ui/library.ts';
import { useMessages } from '../../i18n/provider.tsx';
import { cn } from '../../lib/cn.ts';
import { countVisit } from '../../lib/visits.ts';
import { useCopyFeedback } from '../copy-button.tsx';

const command = 'bun add heroui-editor';
const peers = '@heroui/react @heroui/styles';
export const installCommand = `${command} ${peers}`;

/** The install command is its own copy button. */
export function CopyCommand({ className }: { className?: string }) {
  const t = useMessages();
  const library = useLibrary();
  const { feedback, copy } = useCopyFeedback(async () => {
    await navigator.clipboard.writeText(installCommand);
    countVisit('copy-install');
  });
  if (library === 'shadcn') return <Link className={cn('copy-command',className)} href="/playground">Playground</Link>;
  return (
    <Button
      className={cn('copy-command', className)}
      aria-label={`${t.stage.copyInstall}: ${installCommand}`}
      data-copied={feedback === 'copied' || undefined}
      onPress={copy}
    >
      <code>
        {command} <span className="copy-command-peers">{peers}</span>
      </code>
      <span className="copy-command-icon" aria-hidden="true">
        <Copy strokeWidth={1.75} />
        <Check strokeWidth={2} />
      </span>
      <span className="sr-only" aria-live="polite">
        {feedback === 'copied'
          ? t.actions.copiedClipboard
          : feedback === 'failed'
            ? t.actions.copyFailed
            : ''}
      </span>
    </Button>
  );
}
