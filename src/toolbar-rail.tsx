import type { BaseSelection, LexicalEditor } from 'lexical';
import { useRef } from 'react';
import { AlignmentMenu, IndentButtons } from './block-format-controls.tsx';
import { BlockSelect } from './block-select.tsx';
import { CodeLanguageMenu } from './code-language-menu.tsx';
import type { ToolbarVariant } from './editor-config.ts';
import type { useEditorMessages } from './editor-messages.tsx';
import { openFind } from './find-command.ts';
import { InsertMenu } from './insert-menu.tsx';
import { MoreFormats } from './more-formats.tsx';
import { OutlineMenu } from './outline-menu.tsx';
import { TableControl } from './table-control.tsx';
import { TextStyleControls } from './text-style-controls.tsx';
import {
  FormatButtons,
  HistoryControls,
  ToolbarDivider,
  ToolbarImageButton,
  ToolbarSearchButton,
} from './toolbar-groups.tsx';
import { ToolbarNarrowLayout } from './toolbar-narrow.tsx';
import { onToolbarKeyDown, useToolbarWheel } from './toolbar-scroll.tsx';
import type { SelectionState } from './use-selection-state.ts';

function ToolbarPrimaryControls({
  editor,
  selection,
  commands,
  builtInImage,
  openImage,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
  commands: ReturnType<typeof useEditorMessages>['commands'];
  builtInImage: boolean;
  openImage: () => void;
}) {
  return (
    <>
      <div className="flex shrink-0 items-center gap-0.5">
        <BlockSelect editor={editor} block={selection.block} />
        <InsertMenu editor={editor} />
      </div>
      <ToolbarDivider />
      <div className="flex shrink-0 items-center gap-0.5">
        <TableControl editor={editor} cellKey={selection.tableCellKey} />
        {builtInImage ? (
          <ToolbarImageButton
            label={commands.insertImage}
            onPress={openImage}
          />
        ) : null}
        <ToolbarSearchButton
          label={commands.findReplace}
          onPress={() => openFind(editor)}
        />
        <OutlineMenu editor={editor} />
      </div>
      <ToolbarDivider />
    </>
  );
}

function ToolbarFormattingControls({
  editor,
  selection,
  commands,
  canUndo,
  canRedo,
  linkOpen,
  linkSelection,
  setLinkOpen,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
  commands: ReturnType<typeof useEditorMessages>['commands'];
  canUndo: boolean;
  canRedo: boolean;
  linkOpen: boolean;
  linkSelection: React.RefObject<BaseSelection | null>;
  setLinkOpen: (update: (open: boolean) => boolean) => void;
}) {
  return (
    <>
      {selection.block === 'code' && (
        <div className="flex shrink-0">
          <CodeLanguageMenu editor={editor} language={selection.codeLanguage} />
        </div>
      )}
      <div className="flex shrink-0 items-center gap-0.5">
        <FormatButtons editor={editor} selection={selection} />
      </div>
      <ToolbarDivider />
      <div className="flex shrink-0 items-center gap-0.5">
        <TextStyleControls editor={editor} selection={selection} />
        <MoreFormats editor={editor} selection={selection} />
      </div>
      <ToolbarDivider />
      <div className="flex shrink-0 items-center gap-0.5">
        <AlignmentMenu editor={editor} alignment={selection.alignment} />
        <IndentButtons editor={editor} indent={selection.indent} />
      </div>
      <ToolbarDivider />
      <HistoryControls
        editor={editor}
        commands={commands}
        canUndo={canUndo}
        canRedo={canRedo}
        linkOpen={linkOpen}
        linkSelection={linkSelection}
        setLinkOpen={setLinkOpen}
      />
    </>
  );
}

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

function ToolbarCompactControls({
  editor,
  selection,
  commands,
  canUndo,
  canRedo,
  linkOpen,
  linkSelection,
  setLinkOpen,
}: ToolbarRailProps) {
  return (
    <>
      <div className="flex shrink-0 items-center gap-0.5">
        <FormatButtons editor={editor} selection={selection} />
        <ToolbarSearchButton
          label={commands.findReplace}
          onPress={() => openFind(editor)}
        />
      </div>
      <ToolbarDivider />
      <HistoryControls
        editor={editor}
        commands={commands}
        canUndo={canUndo}
        canRedo={canRedo}
        linkOpen={linkOpen}
        linkSelection={linkSelection}
        setLinkOpen={setLinkOpen}
        divider={false}
      />
    </>
  );
}

function ToolbarRailContent(props: ToolbarRailProps) {
  if (props.variant === 'compact') return <ToolbarCompactControls {...props} />;
  const {
    editor,
    selection,
    commands,
    canUndo,
    canRedo,
    builtInImage,
    linkOpen,
    linkSelection,
    setLinkOpen,
    openImage,
  } = props;
  return (
    <>
      <ToolbarPrimaryControls
        editor={editor}
        selection={selection}
        commands={commands}
        builtInImage={builtInImage}
        openImage={openImage}
      />
      <ToolbarFormattingControls
        editor={editor}
        selection={selection}
        commands={commands}
        canUndo={canUndo}
        canRedo={canRedo}
        linkOpen={linkOpen}
        linkSelection={linkSelection}
        setLinkOpen={setLinkOpen}
      />
    </>
  );
}

export function ToolbarRail(props: ToolbarRailProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useToolbarWheel(scrollRef);
  const compact = props.variant === 'compact';

  return (
    <div className="@container/toolbar w-full min-w-0">
      <div
        ref={scrollRef}
        role="toolbar"
        aria-label={props.commands.formatting}
        data-editor-scroll
        data-scroll-shadow-mode={compact ? 'auto' : undefined}
        onKeyDownCapture={onToolbarKeyDown}
        className={
          compact
            ? 'scroll-shadow scroll-shadow--horizontal scroll-shadow--fade [--scroll-shadow-size:20px] flex w-full min-w-0 flex-nowrap items-center gap-x-1.5 overflow-x-auto px-2 py-1.5 [scrollbar-width:thin]'
            : 'flex w-full min-w-0 flex-nowrap items-center gap-x-1.5 overflow-x-auto px-2 py-1.5 [scrollbar-width:thin] @max-[30rem]/toolbar:px-0 @max-[30rem]/toolbar:py-1'
        }
      >
        <div
          className={
            compact ? 'contents' : 'contents @max-[30rem]/toolbar:hidden'
          }
        >
          <ToolbarRailContent {...props} />
        </div>
        {compact ? null : <ToolbarNarrowLayout {...props} />}
      </div>
    </div>
  );
}
