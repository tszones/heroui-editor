import { Button, Dropdown, Label } from '@heroui/react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useBlockTypes } from './use-block-types.ts';

/** Headings show their own weight and relative size before they are chosen. */
const previewClassName: Record<string, string> = {
  h1: 'text-xl/7 font-bold tracking-tight',
  h2: 'text-lg/6 font-semibold tracking-tight',
  h3: 'text-base/6 font-semibold',
  h4: 'text-sm font-semibold',
  h5: 'text-xs font-semibold',
  h6: 'text-xs font-semibold text-muted',
  code: 'font-mono text-[0.8125rem]',
};

/**
 * Block type menu for the selection. Shared by the toolbar above the document
 * and the selection toolbar.
 */
export function EditorBlockTypeMenu({ className }: { className?: string }) {
  const { commands } = useEditorMessages();
  const { apply, current, isDisabled, isMixed, label, options } =
    useBlockTypes();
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
        <Dropdown.Menu
          aria-label={commands.blockType}
          className="min-w-60 gap-0 p-1.5"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={isMixed ? [] : [current.id]}
          onAction={(key) => apply(String(key))}
        >
          {options.map(({ id, icon: ItemIcon, ...option }) => (
            <Dropdown.Item
              key={id}
              id={id}
              textValue={option.label}
              className={cn(
                'min-h-8 rounded-md py-1',
                id === 'bullet' && 'mt-2.5 overflow-visible',
                id === 'bullet' &&
                  "before:absolute before:inset-x-2 before:-top-1.5 before:h-px before:bg-separator before:content-['']"
              )}
            >
              <ItemIcon aria-hidden="true" className="size-4 text-muted" />
              <Label className={previewClassName[id]}>{option.label}</Label>
              <span className="ms-auto flex shrink-0 items-center gap-2 ps-4">
                {option.shortcut ? (
                  <kbd dir="ltr" className="font-sans text-xs text-muted">
                    {option.shortcut}
                  </kbd>
                ) : null}
                <Check
                  aria-hidden="true"
                  className={cn('size-4', !option.isActive && 'invisible')}
                />
              </span>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
