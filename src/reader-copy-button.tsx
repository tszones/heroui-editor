'use client';

import { Check, Copy, CopyX } from 'lucide-react';
import { useRef, useState } from 'react';
import { codeClasses } from './block-classes.ts';

/** HeroUI's button classes on a native button; hidden when scripts are off. */
export function CopyCodeButton({
  copy,
  copyAria,
  copied,
  copyFailed,
}: {
  copy: string;
  copyAria: string;
  copied: string;
  copyFailed: string;
}) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onClick = async (button: HTMLButtonElement) => {
    const code = button.closest('[data-reader-code]')?.querySelector('pre');
    try {
      await navigator.clipboard.writeText(code?.textContent ?? '');
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setStatus('idle'), 1800);
  };
  const Icon = { idle: Copy, copied: Check, failed: CopyX }[status];
  const label = { idle: copy, copied, failed: copyFailed }[status];
  return (
    <button
      type="button"
      data-slot="button"
      aria-label={status === 'idle' ? copyAria : label}
      onClick={(event) => void onClick(event.currentTarget)}
      className={`button button--sm button--ghost ${codeClasses.copy} [@media(scripting:none)]:invisible`}
    >
      <Icon className="size-3.5" />
      <span aria-live="polite">{label}</span>
    </button>
  );
}
