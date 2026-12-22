'use client';

import { ToggleButton } from '@heroui/react';
import {
  EditorToggleButton,
  SelectionLinkButton,
  SelectionToolbar,
  useBlockTypes,
} from 'heroui-editor';
import { Bold, Italic } from 'lucide-react';
import type { ReactNode } from 'react';

const types = ['h2', 'h3', 'quote'] as const;

/** Press once to apply a type, press again to go back to text. */
function BlockToggles() {
  const { apply, options } = useBlockTypes(types);
  return options.map(({ id, icon: Icon, label, isActive }) => (
    <ToggleButton
      key={id}
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label={label}
      isSelected={isActive}
      onPress={() => apply(isActive ? 'paragraph' : id)}
    >
      <Icon aria-hidden="true" />
    </ToggleButton>
  ));
}

const buttons =
  '[&_button]:size-8 [&_button]:min-w-8 [&_button]:rounded-md [&_button]:bg-transparent [&_button]:text-background [&_button:hover]:bg-background/15 [&_button[data-selected=true]]:bg-background [&_button[data-selected=true]]:text-foreground';

/** A short strip in the opposite color, pointing at the selected words. */
export function InverseSelectionToolbar({ start }: { start?: ReactNode }) {
  return (
    <SelectionToolbar
      align="center"
      data-editor-overlay="field"
      className={`rounded-lg p-1 data-[view=tools]:bg-foreground data-[view=tools]:text-background data-[view=link]:bg-overlay data-[view=link]:shadow-overlay ${buttons}`}
    >
      {({ can, side }) => (
        <div className="flex items-center gap-0.5">
          {start}
          {can.inline ? (
            <>
              <EditorToggleButton command="bold">
                <Bold aria-hidden="true" className="size-4" />
              </EditorToggleButton>
              <EditorToggleButton command="italic">
                <Italic aria-hidden="true" className="size-4" />
              </EditorToggleButton>
            </>
          ) : null}
          <SelectionLinkButton />
          <span aria-hidden="true" className="mx-1 h-4 w-px bg-background/30" />
          {can.block ? <BlockToggles /> : null}
          <span
            aria-hidden="true"
            className={`pointer-coarse:hidden absolute left-(--selection-x) size-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-foreground ${
              side === 'above' ? '-bottom-1' : '-top-1'
            }`}
          />
        </div>
      )}
    </SelectionToolbar>
  );
}
