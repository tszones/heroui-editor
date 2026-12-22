'use client';

import { Button } from '@heroui/react';
import {
  EditorToggleButton,
  SelectionLinkButton,
  SelectionToolbar,
  useEditorMessages,
} from 'heroui-editor';
import { Bold, Italic, PencilLine } from 'lucide-react';
import { type ReactNode, useState } from 'react';

const focusFirst = (group: HTMLElement | null) =>
  group?.querySelector('button')?.focus({ preventScroll: true });

/** Starts as one small button in the margin beside the selected line. */
function Expandable({ start }: { start?: ReactNode }) {
  const { floatingToolbar } = useEditorMessages();
  const [expandedBy, setExpandedBy] = useState<'keyboard' | 'pointer'>();
  if (!expandedBy)
    return (
      <Button
        isIconOnly
        size="sm"
        aria-label={floatingToolbar.label}
        className="size-7 min-w-7 rounded-full"
        onPress={({ pointerType }) =>
          setExpandedBy(
            pointerType === 'keyboard' || pointerType === 'virtual'
              ? 'keyboard'
              : 'pointer'
          )
        }
      >
        <PencilLine aria-hidden="true" className="size-3.5" />
      </Button>
    );
  return (
    <div
      // The button that had focus is gone, so the keyboard goes on in here.
      ref={expandedBy === 'keyboard' ? focusFirst : undefined}
      data-editor-overlay=""
      className="flex flex-col items-center rounded-full border border-separator bg-overlay p-0.5 text-overlay-foreground shadow-overlay [&_button]:rounded-full"
    >
      {start}
      <EditorToggleButton command="bold">
        <Bold aria-hidden="true" className="size-4" />
      </EditorToggleButton>
      <EditorToggleButton command="italic">
        <Italic aria-hidden="true" className="size-4" />
      </EditorToggleButton>
      <SelectionLinkButton />
    </div>
  );
}

/**
 * Stays out of the way until you ask for it. Bold, italic and link only. On a
 * page without margins, keep room for it with `contentClassName="pe-14"`.
 */
export function MinimalSelectionToolbar({ start }: { start?: ReactNode }) {
  return (
    <SelectionToolbar
      placement="side"
      aria-orientation="vertical"
      data-editor-overlay="field"
      className="data-[view=link]:rounded-xl data-[view=link]:bg-overlay data-[view=link]:p-1 data-[view=link]:shadow-overlay"
    >
      {({ can, isOpen }) =>
        can.inline ? <Expandable key={String(isOpen)} start={start} /> : null
      }
    </SelectionToolbar>
  );
}
