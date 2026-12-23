import { Button, Popover } from '@heroui/react';
import { SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';

/** Corner button of a block and the popover with its options. */
export function BlockSettings({
  name,
  isShown,
  children,
}: {
  name: string;
  /** The writer is in the block. Pointing at it shows the button as well. */
  isShown: boolean;
  children: ReactNode;
}) {
  const { blockStyles } = useEditorMessages();
  const label = blockStyles.settings.replace('{block}', name);
  return (
    <div
      contentEditable={false}
      className={cn(
        'absolute end-1 top-0 z-10 -translate-y-1/2 transition-opacity focus-within:opacity-100 group-hover/block:opacity-100 has-aria-expanded:opacity-100 motion-reduce:transition-none',
        !isShown && 'opacity-0'
      )}
    >
      <Popover>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={label}
          className="size-7 min-w-7 rounded-md border border-separator bg-overlay text-muted shadow-surface hover:text-foreground [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:size-11"
        >
          <SlidersHorizontal aria-hidden="true" className="size-3.5" />
        </Button>
        <Popover.Content placement="bottom end" data-editor-overlay="">
          <Popover.Dialog aria-label={label} className="w-72 max-w-[90vw] p-4">
            {children}
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    </div>
  );
}
