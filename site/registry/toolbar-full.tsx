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

const formats = [
  ['bold', Bold],
  ['italic', Italic],
  ['underline', Underline],
  ['strikethrough', Strikethrough],
  ['code', Code],
] as const;
const lists = [
  ['bullet', List],
  ['number', ListOrdered],
  ['check', ListChecks],
] as const;

function Divider() {
  return (
    <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-separator" />
  );
}

function Inserts() {
  const { commands } = useEditorMessages();
  const { openFind, openImage, toggleLink } = useDocumentToolbar();
  const actions = [
    [commands.link, Link2, toggleLink],
    [commands.insertImage, ImagePlus, openImage],
    [commands.divider, Minus, insertHorizontalRule],
    [commands.findReplace, Search, openFind],
  ] as const;
  return (
    <>
      <EditorTableMenu />
      {actions.map(([label, Icon, run]) =>
        run ? (
          <EditorCommandButton key={label} label={label} onCommand={run}>
            <Icon aria-hidden="true" className="size-4" />
          </EditorCommandButton>
        ) : null
      )}
    </>
  );
}

/** Everything on one row. It scrolls sideways when the editor is narrow. */
export function FullToolbar() {
  return (
    <DocumentToolbar
      frameClassName="border-b border-separator"
      className="flex items-center gap-0.5 overflow-x-auto px-2 py-1.5 [scrollbar-width:none] [&_button]:shrink-0 pointer-coarse:[&_button]:min-h-10 pointer-coarse:[&_button]:min-w-10"
    >
      <EditorActionButton action="undo">
        <Undo2 aria-hidden="true" className="size-4" />
      </EditorActionButton>
      <EditorActionButton action="redo">
        <Redo2 aria-hidden="true" className="size-4" />
      </EditorActionButton>
      <Divider />
      <EditorBlockTypeMenu className="w-32" />
      <Divider />
      {formats.map(([command, Icon]) => (
        <EditorToggleButton key={command} command={command}>
          <Icon aria-hidden="true" className="size-4" />
        </EditorToggleButton>
      ))}
      <EditorColorMenu />
      <EditorMoreFormatsMenu />
      <Divider />
      {lists.map(([command, Icon]) => (
        <EditorToggleButton key={command} command={command}>
          <Icon aria-hidden="true" className="size-4" />
        </EditorToggleButton>
      ))}
      <EditorAlignmentMenu />
      <Divider />
      <Inserts />
      <EditorInsertMenu />
    </DocumentToolbar>
  );
}
