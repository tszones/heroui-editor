import { Button, Popover } from '@heroui/react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import { ColorSwatches } from './panels-on-demand.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { useTextColors } from './use-text-colors.ts';

/** Text color and highlight in one panel. */
export function EditorColorMenu({ className }: { className?: string }) {
  const editor = useEditorComposer();
  const { commands } = useEditorMessages();
  const colors = useTextColors();
  if (
    !isFormatAllowed(editor, 'color') &&
    !isFormatAllowed(editor, 'backgroundColor')
  )
    return null;
  return (
    <Popover>
      <Button
        size="sm"
        variant="ghost"
        aria-label={commands.color}
        className={cn('h-8 min-w-0 gap-1 rounded-md px-1.5', className)}
      >
        <span
          aria-hidden="true"
          className="grid size-5 place-items-center rounded-sm border-b-[3px] text-sm/4 font-semibold"
          style={{
            background: colors.highlight || undefined,
            borderColor: colors.color || 'currentColor',
          }}
        >
          A
        </span>
        <ChevronDown aria-hidden="true" className="size-3 text-muted" />
      </Button>
      <Popover.Content
        data-editor-overlay=""
        placement="bottom"
        className="rounded-xl"
      >
        <Popover.Dialog
          aria-label={commands.color}
          className="flex flex-col gap-3 p-3"
        >
          <ColorSwatches />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
