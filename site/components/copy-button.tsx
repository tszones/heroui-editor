import { Button } from '@heroui/react';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../lib/cn.ts';

export function CopyButton({
  value,
  className,
  label = 'Copy',
  ariaLabel,
  isIconOnly = false,
}: {
  value: string | (() => string | Promise<string>);
  className?: string;
  label?: string;
  ariaLabel?: string;
  isIconOnly?: boolean;
}) {
  const [feedback, setFeedback] = useState<'copied' | 'failed' | null>(null);
  const copied = feedback === 'copied';
  const message = copied
    ? 'Copied'
    : feedback === 'failed'
      ? 'Copy failed'
      : label;
  const accessibleName = feedback ? message : (ariaLabel ?? label);
  return (
    <Button
      size="sm"
      variant="ghost"
      isIconOnly={isIconOnly}
      aria-label={copied ? 'Copied to clipboard' : accessibleName}
      className={cn('shrink-0 text-muted', className)}
      onPress={async () => {
        try {
          await navigator.clipboard.writeText(
            typeof value === 'function' ? await value() : value
          );
          setFeedback('copied');
        } catch {
          setFeedback('failed');
        } finally {
          window.setTimeout(() => setFeedback(null), 1600);
        }
      }}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {isIconOnly ? null : <span aria-live="polite">{message}</span>}
    </Button>
  );
}
