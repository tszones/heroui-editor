import { Button } from '@heroui/react';
import { Check, Copy } from 'lucide-react';
import { useRef, useState } from 'react';
import { useMessages } from '../i18n/provider.tsx';
import { cn } from '../lib/cn.ts';
import { countVisit, type VisitAction } from '../lib/visits.ts';

export type CopyFeedback = 'idle' | 'copied' | 'failed';

export function useCopyFeedback(
  copyValue: () => Promise<void>,
  resetDelay = 1600
) {
  const [feedback, setFeedback] = useState<CopyFeedback>('idle');
  const reset = useRef<number>(undefined);
  const copy = async () => {
    window.clearTimeout(reset.current);
    try {
      await copyValue();
      setFeedback('copied');
    } catch {
      setFeedback('failed');
    } finally {
      reset.current = window.setTimeout(() => setFeedback('idle'), resetDelay);
    }
  };
  return { feedback, setFeedback, copy };
}

export function CopyButton({
  value,
  className,
  label,
  ariaLabel,
  isIconOnly = false,
  isPrimary = false,
  isDisabled,
  action,
}: {
  value: string | (() => string | Promise<string>);
  className?: string;
  label?: string;
  ariaLabel?: string;
  isIconOnly?: boolean;
  isPrimary?: boolean;
  isDisabled?: boolean;
  action?: VisitAction;
}) {
  const t = useMessages();
  const { feedback, copy } = useCopyFeedback(async () => {
    await navigator.clipboard.writeText(
      typeof value === 'function' ? await value() : value
    );
    if (action) countVisit(action);
  });
  const copied = feedback === 'copied';
  const resolvedLabel = label ?? t.actions.copy;
  const message = copied
    ? t.actions.copied
    : feedback === 'failed'
      ? t.actions.copyFailed
      : resolvedLabel;
  const accessibleName =
    feedback === 'idle' ? (ariaLabel ?? resolvedLabel) : message;
  return (
    <Button
      size="sm"
      variant={isPrimary ? 'primary' : 'ghost'}
      isIconOnly={isIconOnly}
      isDisabled={isDisabled}
      aria-label={copied ? t.actions.copiedClipboard : accessibleName}
      className={cn('shrink-0', !isPrimary && 'text-muted', className)}
      onPress={copy}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {isIconOnly ? null : <span aria-live="polite">{message}</span>}
    </Button>
  );
}
