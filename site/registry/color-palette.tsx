'use client';

import { Button, Popover } from '@heroui/react';
import {
  type ColorOption,
  useEditorMessages,
  useTextColors,
} from 'heroui-editor';
import { Check, Palette } from 'lucide-react';

function Row({
  label,
  options,
  onSelect,
  isText,
}: {
  label: string;
  options: readonly ColorOption[];
  onSelect: (value: string) => void;
  isText?: boolean;
}) {
  return (
    <fieldset className="flex gap-2" aria-label={label}>
      {options.map(({ value, label: name, isActive }) => (
        <Button
          key={value || 'reset'}
          isIconOnly
          variant="ghost"
          aria-label={name}
          aria-pressed={isActive}
          className={`size-9 min-w-9 rounded-full border text-base font-semibold ${isActive ? 'border-foreground' : 'border-separator'}`}
          style={isText ? { color: value || undefined } : { background: value }}
          onPress={() => onSelect(value)}
        >
          {isText ? 'A' : null}
          {!isText && isActive ? (
            <Check aria-hidden="true" className="size-4" />
          ) : null}
        </Button>
      ))}
    </fieldset>
  );
}

/** Two rows of round swatches: letters on top, markers below. */
export function ColorPalettePanel() {
  const { writing } = useEditorMessages();
  const colors = useTextColors();
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl p-3">
      <Row
        isText
        label={writing.textColor}
        options={colors.textOptions}
        onSelect={colors.setColor}
      />
      <Row
        label={writing.highlightColor}
        options={colors.highlightOptions}
        onSelect={colors.setHighlight}
      />
    </div>
  );
}

export function ColorPalette() {
  const { commands } = useEditorMessages();
  return (
    <Popover>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={commands.color}
        className="size-8 min-w-8 rounded-md"
      >
        <Palette aria-hidden="true" className="size-4" />
      </Button>
      <Popover.Content
        data-editor-overlay=""
        placement="bottom"
        className="rounded-2xl"
      >
        <Popover.Dialog aria-label={commands.color} className="p-0">
          <ColorPalettePanel />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
