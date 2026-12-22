'use client';

import { Button, ToggleButton } from '@heroui/react';
import {
  DocumentToolbar,
  type EditorFormatCommand,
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
  type LucideIcon,
  Minus,
  Strikethrough,
  Table2,
  Underline,
} from 'lucide-react';
import type { ReactNode } from 'react';

const formats: [EditorFormatCommand, LucideIcon][] = [
  ['bold', Bold],
  ['italic', Italic],
  ['underline', Underline],
  ['strikethrough', Strikethrough],
  ['code', Code],
];

const tileClassName =
  'h-13 min-w-12 shrink-0 flex-col gap-1 rounded-lg px-1.5 text-[0.6875rem]/none font-normal data-[selected=true]:bg-default! data-[selected=true]:text-foreground!';

/** A named group. Groups with a lower priority move into the menu first. */
function Group({
  name,
  priority,
  label,
  children,
}: {
  name: string;
  priority: number;
  label: string;
  children: ReactNode;
}) {
  return (
    <ToolbarItem
      name={name}
      priority={priority}
      role="group"
      aria-label={label}
      className="flex-col gap-0 self-stretch border-separator px-1.5 not-last:border-e in-data-toolbar-menu:border-0"
    >
      <div className="flex flex-1 items-center gap-0.5">{children}</div>
      <span aria-hidden="true" className="text-center text-xs text-muted">
        {label}
      </span>
    </ToolbarItem>
  );
}

function BlockTiles({
  types,
  ...group
}: {
  name: string;
  priority: number;
  label: string;
  types: string[];
}) {
  const { apply, options } = useBlockTypes(types);
  return (
    <Group {...group}>
      {options.map(({ id, icon: Icon, label: name, isActive }) => (
        <ToggleButton
          key={id}
          variant="ghost"
          isSelected={isActive}
          className={tileClassName}
          onPress={() => apply(id)}
        >
          <Icon aria-hidden="true" className="size-4.5" />
          {name}
        </ToggleButton>
      ))}
    </Group>
  );
}

function InsertTiles() {
  const { commands, slash } = useEditorMessages();
  const { editor, openImage, toggleLink } = useDocumentToolbar();
  const actions = [
    [commands.link, Link2, toggleLink],
    [slash.table, Table2, () => insertTable(editor)],
    [slash.image, ImagePlus, openImage],
    [slash.divider, Minus, () => insertHorizontalRule(editor)],
  ] as const;
  return (
    <Group name="insert" priority={2} label={commands.insertBlocks}>
      {actions.map(([label, Icon, run]) =>
        run ? (
          <Button
            key={label}
            variant="ghost"
            className={tileClassName}
            onPress={run}
          >
            <Icon aria-hidden="true" className="size-4.5" />
            {label}
          </Button>
        ) : null
      )}
    </Group>
  );
}

/** Named groups with a word under every icon. */
export function LabeledToolbar() {
  const { commands } = useEditorMessages();
  return (
    <DocumentToolbar frameClassName="border-b border-separator">
      <ToolbarRow className="px-1 py-2">
        <Group name="formats" priority={4} label={commands.formatting}>
          {formats.map(([command, Icon]) => (
            <EditorToggleButton
              key={command}
              command={command}
              className="h-13! pointer-coarse:min-w-10"
            >
              <Icon aria-hidden="true" className="size-4.5" />
            </EditorToggleButton>
          ))}
        </Group>
        <BlockTiles
          name="blocks"
          priority={3}
          label={commands.textBlocks}
          types={['paragraph', 'h1', 'h2', 'h3', 'quote']}
        />
        <BlockTiles
          name="lists"
          priority={1}
          label={commands.lists}
          types={['bullet', 'number', 'check']}
        />
        <InsertTiles />
      </ToolbarRow>
    </DocumentToolbar>
  );
}
