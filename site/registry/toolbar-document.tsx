'use client';

import {
  DocumentToolbar,
  EditorActionButton,
  EditorBlockTypeMenu,
  EditorColorMenu,
  EditorCommandButton,
  EditorFontMenu,
  EditorOutlineMenu,
  EditorTableMenu,
  EditorToggleButton,
  indentBlock,
  outdentBlock,
  useDocumentToolbar,
  useEditorMessages,
} from 'heroui-editor';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ImagePlus,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Search,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react';

const groups = [
  [
    ['bold', Bold],
    ['italic', Italic],
    ['underline', Underline],
    ['strikethrough', Strikethrough],
  ],
  [
    ['align-start', AlignLeft],
    ['align-center', AlignCenter],
    ['align-end', AlignRight],
    ['align-justify', AlignJustify],
  ],
  [
    ['bullet', List],
    ['number', ListOrdered],
  ],
] as const;

const rowClassName =
  'flex items-center gap-0.5 overflow-x-auto px-3 [scrollbar-width:none] [&_button]:shrink-0';

function Divider() {
  return (
    <span
      aria-hidden="true"
      className="mx-1.5 h-5 w-px shrink-0 bg-separator"
    />
  );
}

/** What the text is: its style, font and size. */
function DocumentRow() {
  const { commands } = useEditorMessages();
  const { openFind, openImage, toggleLink } = useDocumentToolbar();
  const actions = [
    [commands.link, Link2, toggleLink],
    [commands.insertImage, ImagePlus, openImage],
    [commands.findReplace, Search, openFind],
  ] as const;
  return (
    <div className={`${rowClassName} pt-2 pb-1`}>
      <EditorBlockTypeMenu className="w-36 border border-separator" />
      <EditorFontMenu
        property="fontFamily"
        className="ms-1.5 w-36 border border-separator"
      />
      <EditorFontMenu
        property="fontSize"
        className="mx-1.5 w-32 border border-separator"
      />
      <span className="flex-1" />
      <EditorTableMenu />
      {actions.map(([label, Icon, run]) =>
        run ? (
          <EditorCommandButton key={label} label={label} onCommand={run}>
            <Icon aria-hidden="true" className="size-4" />
          </EditorCommandButton>
        ) : null
      )}
      <EditorOutlineMenu />
    </div>
  );
}

/** Two rows, as in a word processor. Alignment has its own four buttons. */
export function DocumentStyleToolbar() {
  const { commands } = useEditorMessages();
  return (
    <DocumentToolbar
      frameClassName="border-b border-separator"
      className="flex flex-col pointer-coarse:[&_button]:min-h-10 pointer-coarse:[&_button]:min-w-10"
    >
      <DocumentRow />
      <div className={`${rowClassName} pb-2`}>
        <EditorActionButton action="undo">
          <Undo2 aria-hidden="true" className="size-4" />
        </EditorActionButton>
        <EditorActionButton action="redo">
          <Redo2 aria-hidden="true" className="size-4" />
        </EditorActionButton>
        {groups.map((group) => (
          <div key={group[0][0]} className="flex items-center gap-0.5">
            <Divider />
            {group.map(([command, Icon]) => (
              <EditorToggleButton key={command} command={command}>
                <Icon aria-hidden="true" className="size-4" />
              </EditorToggleButton>
            ))}
          </div>
        ))}
        <EditorCommandButton label={commands.outdent} onCommand={outdentBlock}>
          <IndentDecrease aria-hidden="true" className="size-4" />
        </EditorCommandButton>
        <EditorCommandButton label={commands.indent} onCommand={indentBlock}>
          <IndentIncrease aria-hidden="true" className="size-4" />
        </EditorCommandButton>
        <Divider />
        <EditorColorMenu />
      </div>
    </DocumentToolbar>
  );
}
