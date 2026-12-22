'use client';

import {
  DocumentToolbar,
  EditorActionButton,
  EditorAlignmentMenu,
  EditorBlockTypeMenu,
  EditorColorMenu,
  EditorCommandButton,
  EditorInsertMenu,
  EditorMoreFormatsMenu,
  EditorTableMenu,
  EditorToggleButton,
  insertHorizontalRule,
  ToolbarItem,
  ToolbarRow,
  ToolbarSeparator,
  useDocumentToolbar,
  useEditorMessages,
} from 'heroui-editor';
import {
  Bold,
  Code,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Redo2,
  Search,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react';

// The number is how long a control stays: what does not fit moves into a menu,
// the lowest number first.
const formats = [
  ['bold', Bold, 8],
  ['italic', Italic, 8],
  ['underline', Underline, 7],
  ['strikethrough', Strikethrough, 3],
  ['code', Code, 3],
] as const;
const lists = [
  ['bullet', List, 5],
  ['number', ListOrdered, 5],
  ['check', ListChecks, 4],
] as const;

function Toggles({ items }: { items: typeof formats | typeof lists }) {
  return items.map(([command, Icon, priority]) => (
    <ToolbarItem key={command} name={command} priority={priority}>
      <EditorToggleButton command={command}>
        <Icon aria-hidden="true" className="size-4" />
      </EditorToggleButton>
    </ToolbarItem>
  ));
}

function Inserts() {
  const { commands } = useEditorMessages();
  const { openFind, openImage, toggleLink } = useDocumentToolbar();
  const actions = [
    ['link', commands.link, Link2, toggleLink, 7],
    ['image', commands.insertImage, ImagePlus, openImage, 5],
    ['divider', commands.divider, Minus, insertHorizontalRule, 1],
    ['find', commands.findReplace, Search, openFind, 2],
  ] as const;
  return actions.map(([name, label, Icon, run, priority]) =>
    run ? (
      <ToolbarItem key={name} name={name} priority={priority}>
        <EditorCommandButton label={label} onCommand={run}>
          <Icon aria-hidden="true" className="size-4" />
        </EditorCommandButton>
      </ToolbarItem>
    ) : null
  );
}

/** Everything on one row. What does not fit moves into a menu at the end. */
export function FullToolbar() {
  return (
    <DocumentToolbar frameClassName="border-b border-separator">
      <ToolbarRow className="gap-0.5 px-2 py-1.5 pointer-coarse:[&_button]:min-h-10 pointer-coarse:[&_button]:min-w-10">
        <ToolbarItem name="history" priority={8}>
          <EditorActionButton action="undo">
            <Undo2 aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          </EditorActionButton>
          <EditorActionButton action="redo">
            <Redo2 aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          </EditorActionButton>
        </ToolbarItem>
        <ToolbarSeparator className="mx-1" />
        <ToolbarItem name="block" priority={9}>
          <EditorBlockTypeMenu className="w-32" />
        </ToolbarItem>
        <ToolbarSeparator className="mx-1" />
        <Toggles items={formats} />
        <ToolbarItem name="color" priority={6}>
          <EditorColorMenu />
        </ToolbarItem>
        <ToolbarItem name="more-formats" priority={1}>
          <EditorMoreFormatsMenu />
        </ToolbarItem>
        <ToolbarSeparator className="mx-1" />
        <Toggles items={lists} />
        <ToolbarItem name="alignment" priority={2}>
          <EditorAlignmentMenu />
        </ToolbarItem>
        <ToolbarSeparator className="mx-1" />
        <ToolbarItem name="table" priority={4}>
          <EditorTableMenu />
        </ToolbarItem>
        <Inserts />
        <ToolbarItem name="insert" priority={6}>
          <EditorInsertMenu />
        </ToolbarItem>
      </ToolbarRow>
    </DocumentToolbar>
  );
}
