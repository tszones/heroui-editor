import { Button, Dropdown } from '@heroui/react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { BlockTypeList } from './panels-on-demand.tsx';
import { useBlockTypes } from './use-block-types.ts';

/**
 * Block type menu for the selection. Shared by the toolbar above the document
 * and the selection toolbar.
 */
export function EditorBlockTypeMenu({ className }: { className?: string }) {
  const { commands } = useEditorMessages();
  const { current, isDisabled, isMixed, label, options } = useBlockTypes();
  const Icon = current.icon;
  // Text alone leaves nothing to choose.
  if (options.length < 2) return null;
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        data-editor-block-type=""
        aria-label={`${commands.blockType}: ${label}`}
        className={cn('h-8 gap-1.5 rounded-md px-2 pe-1.5', className)}
        isDisabled={isDisabled}
      >
        {isMixed ? null : <Icon aria-hidden="true" className="size-4" />}
        <span className="min-w-0 flex-1 truncate text-start text-sm font-medium">
          {label}
        </span>
        <ChevronDown aria-hidden="true" className="size-3.5 text-muted" />
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="bottom start">
        <BlockTypeList />
      </Dropdown.Popover>
    </Dropdown>
  );
}
