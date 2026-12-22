'use client';

import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import {
  DocumentToolbar,
  EditorActionButton,
  EditorToggleButton,
  insertHorizontalRule,
  insertTable,
  ToolbarItem,
  ToolbarRow,
  useBlockTypes,
  useDocumentToolbar,
  useEditorMessages,
} from 'heroui-editor';
import {
  Bold,
  Code,
  ImagePlus,
  Italic,
  Link2,
  Minus,
  Pilcrow,
  Plus,
  Redo2,
  Strikethrough,
  Table2,
  Type,
  Underline,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';

const formats = [
  ['bold', Bold],
  ['italic', Italic],
  ['underline', Underline],
  ['strikethrough', Strikethrough],
  ['code', Code],
] as const;

const chipClassName = 'h-11 gap-2 rounded-xl px-3.5';

function TextPage() {
  return (
    <>
      <ToolbarItem name="history" className="gap-1">
        <EditorActionButton action="undo">
          <Undo2 aria-hidden="true" className="size-5 rtl:-scale-x-100" />
        </EditorActionButton>
        <EditorActionButton action="redo">
          <Redo2 aria-hidden="true" className="size-5 rtl:-scale-x-100" />
        </EditorActionButton>
      </ToolbarItem>
      {formats.map(([command, Icon]) => (
        <ToolbarItem key={command} name={command}>
          <EditorToggleButton command={command}>
            <Icon aria-hidden="true" className="size-5" />
          </EditorToggleButton>
        </ToolbarItem>
      ))}
    </>
  );
}

function BlockPage() {
  const { apply, options } = useBlockTypes();
  return options.map(({ id, icon: Icon, label, isActive }) => (
    <ToolbarItem key={id} name={id} className="snap-start">
      <ToggleButton
        isSelected={isActive}
        className={chipClassName}
        onPress={() => apply(id)}
      >
        <Icon aria-hidden="true" />
        {label}
      </ToggleButton>
    </ToolbarItem>
  ));
}

function InsertPage() {
  const { commands, slash } = useEditorMessages();
  const { editor, openImage, toggleLink } = useDocumentToolbar();
  const actions = [
    [commands.link, Link2, toggleLink],
    [slash.image, ImagePlus, openImage],
    [slash.table, Table2, () => insertTable(editor)],
    [slash.divider, Minus, () => insertHorizontalRule(editor)],
  ] as const;
  return actions.map(([label, Icon, run]) =>
    run ? (
      <ToolbarItem key={label} name={label} className="snap-start">
        <Button variant="tertiary" className={chipClassName} onPress={run}>
          <Icon aria-hidden="true" />
          {label}
        </Button>
      </ToolbarItem>
    ) : null
  );
}

const pages = { text: TextPage, block: BlockPage, insert: InsertPage };

/** For phones: three pages of 44 px controls that swipe sideways. */
export function SwipeToolbar() {
  const { commands } = useEditorMessages();
  const [page, setPage] = useState<keyof typeof pages>('text');
  const Page = pages[page];
  const tabs = [
    ['text', commands.formatting, Type],
    ['block', commands.blockType, Pilcrow],
    ['insert', commands.insertBlocks, Plus],
  ] as const;
  return (
    <DocumentToolbar
      frameClassName="border-t border-separator bg-overlay text-overlay-foreground"
      className="flex flex-col"
    >
      <ToolbarRow
        key={page}
        className="snap-x gap-1 px-2 pt-2 [&_[data-editor-control]]:size-11 [&_[data-editor-control]]:min-w-11"
      >
        <Page />
      </ToolbarRow>
      <ToggleButtonGroup
        disallowEmptySelection
        aria-label={commands.formatting}
        selectionMode="single"
        selectedKeys={[page]}
        className="flex w-full p-2"
        onSelectionChange={(keys) => {
          const next = tabs.find(([id]) => keys.has(id));
          if (next) setPage(next[0]);
        }}
      >
        {tabs.map(([id, label, Icon]) => (
          <ToggleButton
            key={id}
            id={id}
            aria-label={label}
            className="h-11 flex-1 data-[selected=true]:text-foreground"
          >
            <Icon aria-hidden="true" />
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </DocumentToolbar>
  );
}
