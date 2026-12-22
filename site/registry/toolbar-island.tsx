'use client';

import { Button, ListBox, Popover } from '@heroui/react';
import {
  DocumentToolbar,
  EditorActionButton,
  EditorColorMenu,
  EditorCommandButton,
  EditorToggleButton,
  ToolbarItem,
  ToolbarRow,
  useBlockTypes,
  useDocumentToolbar,
  useEditorMessages,
} from 'heroui-editor';
import { Bold, ChevronUp, Italic, Link2, Underline, Undo2 } from 'lucide-react';
import { useState } from 'react';

const formats = [
  ['bold', Bold, 5],
  ['italic', Italic, 5],
  ['underline', Underline, 2],
] as const;

/** Block types as tiles that open upwards, away from the screen edge. */
function BlockTiles() {
  const { commands } = useEditorMessages();
  const { apply, label, options } = useBlockTypes();
  const [isOpen, setOpen] = useState(false);
  return (
    <Popover isOpen={isOpen} onOpenChange={setOpen}>
      <Button
        aria-label={`${commands.blockType}: ${label}`}
        className="h-9 gap-1.5 rounded-full px-4 text-sm"
      >
        {label}
        <ChevronUp aria-hidden="true" className="size-3.5!" />
      </Button>
      <Popover.Content
        data-editor-overlay=""
        placement="top start"
        className="rounded-2xl"
      >
        <Popover.Dialog aria-label={commands.blockType} className="p-1.5">
          <ListBox
            autoFocus
            aria-label={commands.blockType}
            escapeKeyBehavior="none"
            layout="grid"
            selectionMode="single"
            className="grid w-76 grid-cols-2 gap-0.5 p-0"
            selectedKeys={options.filter((o) => o.isActive).map((o) => o.id)}
            onSelectionChange={(keys) => {
              const [key] = keys;
              if (key) apply(String(key));
              setOpen(false);
            }}
          >
            {options.map(({ id, icon: Icon, label: name }) => (
              <ListBox.Item
                key={id}
                id={id}
                textValue={name}
                className="mt-0! min-h-9 rounded-lg data-[selected=true]:bg-accent-soft data-[selected=true]:text-foreground"
              >
                <Icon aria-hidden="true" className="size-4" />
                {name}
              </ListBox.Item>
            ))}
          </ListBox>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}

function LinkButton() {
  const { commands } = useEditorMessages();
  const { toggleLink } = useDocumentToolbar();
  return (
    <EditorCommandButton label={commands.link} onCommand={toggleLink}>
      <Link2 aria-hidden="true" className="size-4" />
    </EditorCommandButton>
  );
}

/** A floating pill under the text. Use it with `toolbarPosition="bottom"`. */
export function IslandToolbar() {
  return (
    <DocumentToolbar
      data-editor-overlay=""
      className="mx-auto mb-4 w-fit max-w-[calc(100%-1.5rem)] overflow-hidden rounded-full border border-separator bg-overlay text-overlay-foreground shadow-overlay [&_button]:rounded-full"
    >
      <ToolbarRow className="gap-0.5 p-1.5">
        <ToolbarItem name="block" priority={6} className="me-1.5">
          <BlockTiles />
        </ToolbarItem>
        {formats.map(([command, Icon, priority]) => (
          <ToolbarItem key={command} name={command} priority={priority}>
            <EditorToggleButton command={command}>
              <Icon aria-hidden="true" className="size-4" />
            </EditorToggleButton>
          </ToolbarItem>
        ))}
        <ToolbarItem name="color" priority={1}>
          <EditorColorMenu />
        </ToolbarItem>
        <ToolbarItem name="link" priority={4}>
          <LinkButton />
        </ToolbarItem>
        <ToolbarItem name="undo" priority={3}>
          <EditorActionButton action="undo">
            <Undo2 aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          </EditorActionButton>
        </ToolbarItem>
      </ToolbarRow>
    </DocumentToolbar>
  );
}
