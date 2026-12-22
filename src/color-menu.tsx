import { Button, Popover } from '@heroui/react';
import { Ban, ChevronDown } from 'lucide-react';
import { ToggleButton, ToggleButtonGroup } from 'react-aria-components';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { type ColorOption, useTextColors } from './use-text-colors.ts';

const swatchClassName =
  'grid size-8 cursor-(--cursor-interactive) place-items-center rounded-md border border-separator text-sm font-semibold outline-none data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-focus data-hovered:border-border data-selected:border-foreground';

function Swatches({
  label,
  options,
  onChange,
  kind,
}: {
  label: string;
  options: ColorOption[];
  onChange: (value: string) => void;
  kind: 'text' | 'highlight';
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-muted">{label}</p>
      <ToggleButtonGroup
        aria-label={label}
        selectionMode="single"
        className="flex gap-1.5"
        selectedKeys={options
          .filter(({ isActive }) => isActive)
          .map(({ value }) => value || 'reset')}
        onSelectionChange={(keys) => {
          const [key] = keys;
          onChange(key === undefined || key === 'reset' ? '' : String(key));
        }}
      >
        {options.map((option) => (
          <ToggleButton
            key={option.value || 'reset'}
            id={option.value || 'reset'}
            aria-label={option.label}
            className={swatchClassName}
            style={
              kind === 'text'
                ? { color: option.value || undefined }
                : { background: option.value || undefined }
            }
          >
            {kind === 'text' ? (
              <span aria-hidden="true">A</span>
            ) : option.value ? null : (
              <Ban aria-hidden="true" className="size-4 text-muted" />
            )}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

/** Text color and highlight in one panel. */
export function EditorColorMenu({ className }: { className?: string }) {
  const { commands, writing } = useEditorMessages();
  const colors = useTextColors();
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
          <Swatches
            kind="text"
            label={writing.textColor}
            options={colors.textOptions}
            onChange={colors.setColor}
          />
          <Swatches
            kind="highlight"
            label={writing.highlightColor}
            options={colors.highlightOptions}
            onChange={colors.setHighlight}
          />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
