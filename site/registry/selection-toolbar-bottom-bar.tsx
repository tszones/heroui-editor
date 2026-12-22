'use client';

import { ToggleButton } from '@heroui/react';
import {
  EditorToggleButton,
  SelectionLinkButton,
  SelectionToolbar,
  useBlockTypes,
  useEditorMessages,
  useTextColors,
} from 'heroui-editor';
import { Bold, Italic, Palette, Type, Underline } from 'lucide-react';
import { type ReactNode, useState } from 'react';

const formats = [
  ['bold', Bold],
  ['italic', Italic],
  ['underline', Underline],
] as const;

type Tray = 'blocks' | 'colors' | null;

const trayClassName =
  'flex gap-2 overflow-x-auto border-b border-separator px-3 py-2.5 [scrollbar-width:none]';

function BlockTray() {
  const { apply, options } = useBlockTypes();
  return (
    <div className={trayClassName}>
      {options.map(({ id, label, isActive }) => (
        <ToggleButton
          key={id}
          isSelected={isActive}
          className="h-11 shrink-0 rounded-full px-4"
          onPress={() => apply(id)}
        >
          {label}
        </ToggleButton>
      ))}
    </div>
  );
}

function ColorTray() {
  const { writing } = useEditorMessages();
  const { setColor, textOptions } = useTextColors();
  return (
    <div className={trayClassName}>
      {textOptions.map(({ value, label, isActive }) => (
        <ToggleButton
          key={value}
          isIconOnly
          isSelected={isActive}
          aria-label={`${writing.textColor}: ${label}`}
          className="size-11 min-w-11 rounded-full text-lg font-semibold"
          style={{ color: value || undefined }}
          onPress={() => setColor(value)}
        >
          A
        </ToggleButton>
      ))}
    </div>
  );
}

/**
 * Sits at the bottom edge, away from the system copy menu. Choices open in a
 * tray above the bar, and every target is 44 px.
 */
export function BottomBarSelectionToolbar({ start }: { start?: ReactNode }) {
  const { commands } = useEditorMessages();
  const [tray, setTray] = useState<Tray>(null);
  const trays = [
    ['blocks', commands.blockType, Type],
    ['colors', commands.color, Palette],
  ] as const;
  return (
    <SelectionToolbar
      data-editor-overlay=""
      placement="dock"
      className="border-t border-separator bg-overlay text-overlay-foreground shadow-overlay data-[view=link]:p-2 data-[view=comment]:p-2"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !tray) return;
        event.preventDefault();
        setTray(null);
      }}
    >
      {({ can }) => (
        <>
          {tray === 'blocks' && can.block ? <BlockTray /> : null}
          {tray === 'colors' && can.color ? <ColorTray /> : null}
          <div className="flex items-center justify-around px-2 pb-[env(safe-area-inset-bottom)] [&_button]:h-12 [&_button]:min-w-11 [&_button]:max-w-16 [&_button]:flex-1 [&_button]:rounded-lg [&_svg]:size-5">
            {start}
            {trays.map(([id, label, Icon]) =>
              (id === 'blocks' ? can.block : can.color) ? (
                <ToggleButton
                  key={id}
                  isIconOnly
                  variant="ghost"
                  aria-label={label}
                  aria-expanded={tray === id}
                  isSelected={tray === id}
                  className="rounded-lg"
                  onPress={() => setTray(tray === id ? null : id)}
                >
                  <Icon aria-hidden="true" />
                </ToggleButton>
              ) : null
            )}
            {can.inline
              ? formats.map(([command, Icon]) => (
                  <EditorToggleButton key={command} command={command}>
                    <Icon aria-hidden="true" />
                  </EditorToggleButton>
                ))
              : null}
            <SelectionLinkButton />
          </div>
        </>
      )}
    </SelectionToolbar>
  );
}
