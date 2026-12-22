import { Button, Dropdown } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import { Ellipsis } from 'lucide-react';
import { useEditorMessages } from './editor-messages.tsx';
import { MoreFormatList } from './panels-on-demand.tsx';
import type { SelectionState } from './use-selection-state.ts';

const formats = ['highlight', 'subscript', 'superscript'] as const;

export function MoreFormats({
  editor,
  selection,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
}) {
  const { moreFormats } = useEditorMessages();
  const active = formats.some((format) => selection[format]);
  return (
    <Dropdown>
      <Button
        isIconOnly
        aria-label={moreFormats.label}
        size="sm"
        variant={active ? 'secondary' : 'ghost'}
        className="size-8 min-w-8 rounded-md"
      >
        <Ellipsis className="size-4" />
      </Button>
      <Dropdown.Popover data-editor-overlay="">
        <MoreFormatList editor={editor} selection={selection} />
      </Dropdown.Popover>
    </Dropdown>
  );
}
