import type { BaseSelection, LexicalEditor } from 'lexical';
import { Minus } from 'lucide-react';
import { AlignmentMenu, IndentButtons } from './block-format-controls.tsx';
import { EditorBlockTypeMenu } from './block-select.tsx';
import { supportsBlock } from './block-support.ts';
import { cn } from './cn.ts';
import { CommandButtons, hasCommands } from './defined-commands.tsx';
import { CodeLanguageMenu } from './document-parts-on-demand.tsx';
import type { ToolbarVariant } from './editor-config.ts';
import type { useEditorMessages } from './editor-messages.tsx';
import { openFind } from './find-command.ts';
import { FormatButtons } from './format-buttons.tsx';
import { insertHorizontalRule } from './horizontal-rule.ts';
import { IconButton } from './icon-button.tsx';
import { InsertMenu } from './insert-button.tsx';
import { MoreFormats } from './more-formats.tsx';
import { OutlineMenu } from './outline-menu.tsx';
import { TableControl } from './table-control.tsx';
import { TextStyleControls } from './text-style-controls.tsx';
import { HistoryButtons } from './toolbar-controls.tsx';
import {
  DocumentActions,
  ToolbarImageButton,
  ToolbarSearchButton,
} from './toolbar-groups.tsx';
import { useToolbarKeys } from './toolbar-keys.ts';
import { ToolbarNarrowLayout } from './toolbar-narrow.tsx';
import { ToolbarItem, ToolbarRow, ToolbarSeparator } from './toolbar-row.tsx';
import type { SelectionState } from './use-selection-state.ts';

export type ToolbarRailProps = {
  editor: LexicalEditor;
  selection: SelectionState;
  commands: ReturnType<typeof useEditorMessages>['commands'];
  canUndo: boolean;
  canRedo: boolean;
  builtInImage: boolean;
  linkOpen: boolean;
  linkSelection: React.RefObject<BaseSelection | null>;
  setLinkOpen: (update: (open: boolean) => boolean) => void;
  openImage: () => void;
  variant: ToolbarVariant;
};

/** Buttons from `extensions`. An empty item would still take a gap. */
function OwnButtons({ editor }: { editor: LexicalEditor }) {
  if (!hasCommands(editor, 'toolbar')) return null;
  return (
    <ToolbarItem name="commands" priority={5}>
      <CommandButtons />
    </ToolbarItem>
  );
}

/** Every control leaves on its own. The higher the priority, the later. */
function WritingItems({
  editor,
  selection,
  commands,
  ...props
}: ToolbarRailProps) {
  return (
    <>
      <ToolbarItem name="block" priority={9}>
        <EditorBlockTypeMenu />
      </ToolbarItem>
      <ToolbarItem name="insert" priority={6}>
        <InsertMenu editor={editor} />
      </ToolbarItem>
      <OwnButtons editor={editor} />
      <ToolbarSeparator />
      <ToolbarItem name="table" priority={4}>
        <TableControl editor={editor} cellKey={selection.tableCellKey} />
      </ToolbarItem>
      {props.builtInImage ? (
        <ToolbarItem name="image" priority={4}>
          <ToolbarImageButton
            label={commands.insertImage}
            onPress={props.openImage}
          />
        </ToolbarItem>
      ) : null}
      <ToolbarItem name="search" priority={3}>
        <ToolbarSearchButton
          label={commands.findReplace}
          onPress={() => openFind(editor)}
        />
      </ToolbarItem>
      <ToolbarItem name="outline" priority={2}>
        <OutlineMenu editor={editor} />
      </ToolbarItem>
      <ToolbarSeparator />
    </>
  );
}

function FormatItems({ editor, selection }: ToolbarRailProps) {
  return (
    <>
      {selection.block === 'code' ? (
        <ToolbarItem name="language" priority={8}>
          <CodeLanguageMenu editor={editor} language={selection.codeLanguage} />
        </ToolbarItem>
      ) : null}
      <ToolbarItem name="formats" priority={8}>
        <FormatButtons
          editor={editor}
          selection={selection}
          include={['bold', 'italic', 'underline']}
        />
      </ToolbarItem>
      <ToolbarItem name="more-formats" priority={3}>
        <FormatButtons
          editor={editor}
          selection={selection}
          include={['strikethrough', 'code']}
        />
      </ToolbarItem>
      <ToolbarSeparator />
      <ToolbarItem name="text-style" priority={3}>
        <TextStyleControls editor={editor} selection={selection} />
      </ToolbarItem>
      <ToolbarItem name="rare-formats" priority={1}>
        <MoreFormats editor={editor} selection={selection} />
      </ToolbarItem>
      <ToolbarSeparator />
      <ToolbarItem name="alignment" priority={2}>
        <AlignmentMenu editor={editor} alignment={selection.alignment} />
      </ToolbarItem>
      <ToolbarItem name="indent" priority={1}>
        <IndentButtons editor={editor} indent={selection.indent} />
      </ToolbarItem>
      <ToolbarSeparator />
    </>
  );
}

function DocumentItems({ editor, commands, ...props }: ToolbarRailProps) {
  return (
    <>
      <ToolbarItem name="history" priority={7}>
        <HistoryButtons
          editor={editor}
          canUndo={props.canUndo}
          canRedo={props.canRedo}
        />
      </ToolbarItem>
      <ToolbarItem name="link" priority={6}>
        <DocumentActions
          editor={editor}
          commands={commands}
          linkOpen={props.linkOpen}
          linkSelection={props.linkSelection}
          setLinkOpen={props.setLinkOpen}
          divider={false}
        />
      </ToolbarItem>
    </>
  );
}

function DividerItem({ editor, commands }: ToolbarRailProps) {
  if (!supportsBlock(editor, 'divider')) return null;
  return (
    <ToolbarItem name="divider" priority={1}>
      <IconButton
        label={commands.divider}
        icon={Minus}
        onPress={() => insertHorizontalRule(editor)}
      />
    </ToolbarItem>
  );
}

function CompactItems(props: ToolbarRailProps) {
  const { editor, selection, commands } = props;
  return (
    <>
      <ToolbarItem name="formats" priority={8}>
        <FormatButtons editor={editor} selection={selection} />
      </ToolbarItem>
      <ToolbarItem name="search" priority={3}>
        <ToolbarSearchButton
          label={commands.findReplace}
          onPress={() => openFind(editor)}
        />
      </ToolbarItem>
      <ToolbarSeparator />
      <DocumentItems {...props} />
    </>
  );
}

const rowClassName = 'gap-x-1.5 px-2 py-1.5';

export function ToolbarRail(props: ToolbarRailProps) {
  const isCompact = props.variant === 'compact';
  const keys = useToolbarKeys(props.editor);
  return (
    <div
      {...keys}
      role="toolbar"
      aria-label={props.commands.formatting}
      className="@container/toolbar w-full min-w-0"
    >
      {isCompact ? (
        <ToolbarRow className={rowClassName}>
          <CompactItems {...props} />
        </ToolbarRow>
      ) : (
        <>
          <ToolbarRow
            className={cn(
              rowClassName,
              '[@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:@max-[30rem]/toolbar:hidden'
            )}
          >
            <WritingItems {...props} />
            <FormatItems {...props} />
            <DocumentItems {...props} />
            <DividerItem {...props} />
          </ToolbarRow>
          <ToolbarNarrowLayout {...props} />
        </>
      )}
    </div>
  );
}
