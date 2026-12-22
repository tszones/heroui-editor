'use client';

import { Button, ToggleButton } from '@heroui/react';
import {
  DocumentToolbar,
  type EditorFormatCommand,
  EditorToggleButton,
  insertHorizontalRule,
  insertTable,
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

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset cannot be a flex row in every browser
    <div
      role="group"
      aria-label={label}
      className="flex shrink-0 flex-col border-separator px-1.5 not-last:border-e"
    >
      <div className="flex flex-1 items-center gap-0.5">{children}</div>
      <span aria-hidden="true" className="text-center text-xs text-muted">
        {label}
      </span>
    </div>
  );
}

function BlockTiles({ label, types }: { label: string; types: string[] }) {
  const { apply, options } = useBlockTypes(types);
  return (
    <Group label={label}>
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
    <Group label={commands.insertBlocks}>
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
    <DocumentToolbar
      frameClassName="border-b border-separator"
      className="flex overflow-x-auto px-1 py-2 [scrollbar-width:none]"
    >
      <Group label={commands.formatting}>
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
        label={commands.textBlocks}
        types={['paragraph', 'h1', 'h2', 'h3', 'quote']}
      />
      <BlockTiles
        label={commands.lists}
        types={['bullet', 'number', 'check']}
      />
      <InsertTiles />
    </DocumentToolbar>
  );
}
