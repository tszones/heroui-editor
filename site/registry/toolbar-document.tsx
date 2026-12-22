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
  ToolbarItem,
  ToolbarRow,
  ToolbarSeparator,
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
import { Fragment } from 'react';

// The number is how long a group stays: what does not fit moves into a menu,
// the lowest number first.
const groups = [
  [
    8,
    [
      ['bold', Bold],
      ['italic', Italic],
      ['underline', Underline],
      ['strikethrough', Strikethrough],
    ],
  ],
  [
    2,
    [
      ['align-start', AlignLeft],
      ['align-center', AlignCenter],
      ['align-end', AlignRight],
      ['align-justify', AlignJustify],
    ],
  ],
  [
    5,
    [
      ['bullet', List],
      ['number', ListOrdered],
    ],
  ],
] as const;

/** What the text is: its style, font and size. */
function DocumentRow() {
  const { commands } = useEditorMessages();
  const { openFind, openImage, toggleLink } = useDocumentToolbar();
  const actions = [
    ['link', commands.link, Link2, toggleLink, 7],
    ['image', commands.insertImage, ImagePlus, openImage, 6],
    ['find', commands.findReplace, Search, openFind, 3],
  ] as const;
  return (
    <ToolbarRow className="gap-0.5 px-3 pt-2 pb-1">
      <ToolbarItem name="block" priority={9}>
        <EditorBlockTypeMenu className="w-36 border border-separator" />
      </ToolbarItem>
      <ToolbarItem name="font" priority={2} className="ms-1.5">
        <EditorFontMenu
          property="fontFamily"
          className="w-36 border border-separator"
        />
      </ToolbarItem>
      <ToolbarItem name="size" priority={4} className="mx-1.5">
        <EditorFontMenu
          property="fontSize"
          className="w-32 border border-separator"
        />
      </ToolbarItem>
      <span className="flex-1" />
      <ToolbarItem name="table" priority={5}>
        <EditorTableMenu />
      </ToolbarItem>
      {actions.map(([name, label, Icon, run, priority]) =>
        run ? (
          <ToolbarItem key={name} name={name} priority={priority}>
            <EditorCommandButton label={label} onCommand={run}>
              <Icon aria-hidden="true" className="size-4" />
            </EditorCommandButton>
          </ToolbarItem>
        ) : null
      )}
      <ToolbarItem name="outline" priority={1}>
        <EditorOutlineMenu />
      </ToolbarItem>
    </ToolbarRow>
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
      <ToolbarRow className="gap-0.5 px-3 pb-2">
        <ToolbarItem name="history" priority={7}>
          <EditorActionButton action="undo">
            <Undo2 aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          </EditorActionButton>
          <EditorActionButton action="redo">
            <Redo2 aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          </EditorActionButton>
        </ToolbarItem>
        {groups.map(([priority, group]) => (
          <Fragment key={group[0][0]}>
            <ToolbarSeparator className="mx-1.5" />
            <ToolbarItem name={group[0][0]} priority={priority}>
              {group.map(([command, Icon]) => (
                <EditorToggleButton key={command} command={command}>
                  <Icon
                    aria-hidden="true"
                    className={`size-4 ${command.startsWith('align') ? 'rtl:-scale-x-100' : ''}`}
                  />
                </EditorToggleButton>
              ))}
            </ToolbarItem>
          </Fragment>
        ))}
        <ToolbarItem name="indent" priority={1}>
          <EditorCommandButton
            label={commands.outdent}
            onCommand={outdentBlock}
          >
            <IndentDecrease
              aria-hidden="true"
              className="size-4 rtl:-scale-x-100"
            />
          </EditorCommandButton>
          <EditorCommandButton label={commands.indent} onCommand={indentBlock}>
            <IndentIncrease
              aria-hidden="true"
              className="size-4 rtl:-scale-x-100"
            />
          </EditorCommandButton>
        </ToolbarItem>
        <ToolbarSeparator className="mx-1.5" />
        <ToolbarItem name="color" priority={6}>
          <EditorColorMenu />
        </ToolbarItem>
      </ToolbarRow>
    </DocumentToolbar>
  );
}
