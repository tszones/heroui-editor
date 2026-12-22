'use client';

import { ToggleButton } from '@heroui/react';
import {
  type ColorOption,
  EditorToggleButton,
  SelectionLinkButton,
  SelectionToolbar,
  useBlockTypes,
  useEditorMessages,
  useTextColors,
} from 'heroui-editor';
import { Bold, Code, Italic, Strikethrough, Underline } from 'lucide-react';
import type { ReactNode } from 'react';

// Every type here is one press away, so keep the row short.
const types = [
  'paragraph',
  'h1',
  'h2',
  'h3',
  'h4',
  'bullet',
  'number',
  'check',
  'quote',
] as const;

const formats = [
  ['bold', Bold],
  ['italic', Italic],
  ['underline', Underline],
  ['strikethrough', Strikethrough],
  ['code', Code],
] as const;

function BlockRow() {
  const { apply, options } = useBlockTypes(types);
  return (
    <div className="flex gap-0.5 rounded-lg bg-default p-0.5">
      {options.map(({ id, icon: Icon, label, isActive }) => (
        <ToggleButton
          key={id}
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={label}
          isSelected={isActive}
          className="h-8 min-w-8 flex-1 rounded-md data-[selected=true]:bg-overlay data-[selected=true]:text-foreground data-[selected=true]:shadow-sm"
          onPress={() => apply(id)}
        >
          <Icon aria-hidden="true" />
        </ToggleButton>
      ))}
    </div>
  );
}

function ColorDots() {
  const { writing } = useEditorMessages();
  const { textOptions, setColor } = useTextColors();
  const dot = ({ value, label, isActive }: ColorOption) => (
    <ToggleButton
      key={value}
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label={`${writing.textColor}: ${label}`}
      isSelected={isActive}
      className="h-8 w-6 min-w-5 flex-1 rounded-md px-0"
      onPress={() => setColor(value)}
    >
      <span
        aria-hidden="true"
        className="size-3.5 rounded-full"
        style={{ background: value || 'var(--foreground)' }}
      />
    </ToggleButton>
  );
  return <div className="flex min-w-0 flex-1">{textOptions.map(dot)}</div>;
}

/** Two rows without a single menu: blocks above, text below. */
export function TwoRowSelectionToolbar({ start }: { start?: ReactNode }) {
  return (
    <SelectionToolbar
      data-editor-overlay=""
      className="rounded-xl border border-separator bg-overlay p-1.5 text-overlay-foreground shadow-overlay [scrollbar-width:none] data-[view=tools]:overflow-x-auto"
    >
      {({ can, availableWidth }) => (
        <div className="flex flex-col gap-1">
          {can.block ? <BlockRow /> : null}
          {can.inline ? (
            <div className="flex items-center gap-0.5">
              {start}
              {formats
                .slice(0, availableWidth < 360 ? 4 : 5)
                .map(([command, Icon]) => (
                  <EditorToggleButton key={command} command={command}>
                    <Icon aria-hidden="true" className="size-4" />
                  </EditorToggleButton>
                ))}
              <SelectionLinkButton />
              <span aria-hidden="true" className="mx-1 h-5 w-px bg-separator" />
              <ColorDots />
            </div>
          ) : null}
        </div>
      )}
    </SelectionToolbar>
  );
}
