import { ToggleButton, Toolbar, Tooltip } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { BaseSelection, LexicalEditor } from 'lexical';
import {
  Bold,
  Code,
  ImagePlus,
  Italic,
  Link2,
  type LucideIcon,
  Minus,
  Search,
  Strikethrough,
  Underline,
} from 'lucide-react';
import { type RefObject, useRef, useState } from 'react';
import { toggleInlineFormat } from './block-commands.ts';
import { AlignmentMenu, IndentButtons } from './block-format-controls.tsx';
import { BlockSelect } from './block-select.tsx';
import type { InlineFormat } from './blocks.ts';
import { CodeLanguageMenu } from './code-language-menu.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { openFind } from './find-command.ts';
import { FindReplace } from './find-replace.tsx';
import { insertHorizontalRule } from './horizontal-rule.ts';
import { useBuiltInImage, useImageInsertion } from './image-insert.tsx';
import { InsertMenu } from './insert-menu.tsx';
import { LinkEditor } from './link-editor.tsx';
import { captureSelection } from './link-url.ts';
import { MoreFormats } from './more-formats.tsx';
import { OutlineMenu } from './outline-menu.tsx';
import { TableControl } from './table-control.tsx';
import { TextStyleControls } from './text-style-controls.tsx';
import { HistoryButtons, IconButton } from './toolbar-controls.tsx';
import {
  type SelectionState,
  useSelectionState,
} from './use-selection-state.ts';

const iconClassName = 'size-4';

const inlineFormats: Array<{
  format: InlineFormat;
  icon: LucideIcon;
  shortcut: string;
}> = [
  { format: 'bold', icon: Bold, shortcut: '⌘/Ctrl B' },
  { format: 'italic', icon: Italic, shortcut: '⌘/Ctrl I' },
  { format: 'underline', icon: Underline, shortcut: '⌘/Ctrl U' },
  {
    format: 'strikethrough',
    icon: Strikethrough,
    shortcut: '⌘/Ctrl ⇧ S',
  },
  { format: 'code', icon: Code, shortcut: '⌘/Ctrl E' },
];

function FormatButtons({
  editor,
  selection,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
}) {
  const { formats } = useEditorMessages();

  return (
    <>
      {inlineFormats.map(({ format, icon: Icon, shortcut }) => (
        <Tooltip key={format} delay={600}>
          <ToggleButton
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={formats[format]}
            isSelected={selection[format]}
            onPress={() => toggleInlineFormat(editor, format)}
          >
            <Icon className={iconClassName} />
          </ToggleButton>
          <Tooltip.Content>
            {formats[format]} <span className="text-muted">{shortcut}</span>
          </Tooltip.Content>
        </Tooltip>
      ))}
    </>
  );
}
function DocumentActions({
  editor,
  commands,
  linkOpen,
  linkSelection,
  setLinkOpen,
}: {
  editor: LexicalEditor;
  commands: ReturnType<typeof useEditorMessages>['commands'];
  linkOpen: boolean;
  linkSelection: RefObject<BaseSelection | null>;
  setLinkOpen: (update: (open: boolean) => boolean) => void;
}) {
  return (
    <>
      <IconButton
        label={commands.link}
        icon={Link2}
        onPress={() => {
          if (!linkOpen) linkSelection.current = captureSelection(editor);
          setLinkOpen((open) => !open);
        }}
      />
      <IconButton
        label={commands.divider}
        icon={Minus}
        onPress={() => insertHorizontalRule(editor)}
      />
    </>
  );
}

/**
 * The default formatting toolbar. Every control reads from the Lexical
 * selection, so it stays correct for keyboard-driven changes too.
 */
export function EditorToolbar() {
  const [editor] = useLexicalComposerContext();
  const { selection, canUndo, canRedo } = useSelectionState();
  const builtInImage = useBuiltInImage();
  const { openImage, imageDialog } = useImageInsertion(editor);
  const [linkOpen, setLinkOpen] = useState(false);
  const linkSelection = useRef<BaseSelection | null>(null);
  const { commands } = useEditorMessages();

  return (
    <div className="w-full min-w-0 shrink-0 border-b border-separator">
      <Toolbar
        aria-label={commands.formatting}
        data-editor-scroll
        className="flex w-full flex-nowrap items-center gap-x-2 overflow-x-auto px-2 py-1.5 [scrollbar-width:thin] [&>div]:shrink-0"
      >
        <div className="flex items-center gap-0.5">
          <BlockSelect editor={editor} block={selection.block} />
          <InsertMenu editor={editor} />
        </div>
        <div className="flex items-center gap-0.5">
          <TableControl editor={editor} cellKey={selection.tableCellKey} />
          {builtInImage ? (
            <IconButton
              label={commands.insertImage}
              icon={ImagePlus}
              onPress={() => openImage()}
            />
          ) : null}

          <IconButton
            label={commands.findReplace}
            icon={Search}
            onPress={() => openFind(editor)}
          />
          <OutlineMenu editor={editor} />
        </div>
        {selection.block === 'code' && (
          <CodeLanguageMenu editor={editor} language={selection.codeLanguage} />
        )}
        <div className="flex items-center gap-0.5">
          <FormatButtons editor={editor} selection={selection} />
        </div>
        <div className="flex items-center gap-0.5">
          <TextStyleControls editor={editor} selection={selection} />
          <MoreFormats editor={editor} selection={selection} />
        </div>
        <div className="flex items-center gap-0.5">
          <AlignmentMenu editor={editor} alignment={selection.alignment} />
          <IndentButtons editor={editor} indent={selection.indent} />
        </div>
        <div className="flex items-center gap-0.5">
          <HistoryButtons editor={editor} canUndo={canUndo} canRedo={canRedo} />

          <DocumentActions
            editor={editor}
            commands={commands}
            linkOpen={linkOpen}
            linkSelection={linkSelection}
            setLinkOpen={setLinkOpen}
          />
        </div>
      </Toolbar>

      {builtInImage ? imageDialog : null}
      <FindReplace />
      {linkOpen ? (
        <LinkEditor
          editor={editor}
          url={selection.linkUrl}
          selection={linkSelection.current}
          onClose={() => setLinkOpen(false)}
        />
      ) : null}
    </div>
  );
}
