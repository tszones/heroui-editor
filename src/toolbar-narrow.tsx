import { ScrollShadow } from '@heroui/react';
import type { RefObject } from 'react';
import { useRef } from 'react';
import { AlignmentMenu, IndentButtons } from './block-format-controls.tsx';
import { EditorBlockTypeMenu } from './block-select.tsx';
import { CodeLanguageMenu } from './code-language-menu.tsx';
import { openFind } from './find-command.ts';
import { InsertMenu } from './insert-menu.tsx';
import { MoreFormats } from './more-formats.tsx';
import { OutlineMenu } from './outline-menu.tsx';
import { TableControl } from './table-control.tsx';
import { TextStyleControls } from './text-style-controls.tsx';
import { HistoryButtons } from './toolbar-controls.tsx';
import {
  FormatButtons,
  HistoryControls,
  ToolbarDivider,
  ToolbarImageButton,
  ToolbarSearchButton,
} from './toolbar-groups.tsx';
import { ListButtons } from './toolbar-list-buttons.tsx';
import type { ToolbarRailProps } from './toolbar-rail.tsx';
import { useToolbarWheel } from './toolbar-scroll.tsx';

/**
 * Phones cannot see a thin scrollbar, and wrapping every control squeezes a
 * fixed-height editor down to nothing. Below 30rem the first row keeps bold,
 * lists and undo on screen; everything else stays one scrollable row with an
 * edge fade. Wider containers keep the single desktop row.
 */
export function ToolbarNarrowLayout(props: ToolbarRailProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useToolbarWheel(scrollRef);
  return (
    <div
      data-toolbar-narrow=""
      className="hidden w-full min-w-0 @max-[30rem]/toolbar:flex @max-[30rem]/toolbar:flex-col"
    >
      <ToolbarNarrowCore {...props} />
      <ToolbarNarrowOverflow {...props} scrollRef={scrollRef} />
    </div>
  );
}

function ToolbarNarrowCore({
  editor,
  selection,
  canUndo,
  canRedo,
}: ToolbarRailProps) {
  return (
    <div
      data-toolbar-core=""
      className="flex w-full min-w-0 flex-nowrap items-center gap-0.5 px-2 py-1"
    >
      <FormatButtons
        editor={editor}
        selection={selection}
        include={['bold', 'italic', 'underline']}
      />
      <ListButtons editor={editor} block={selection.block} />
      <div className="flex shrink-0 items-center gap-0.5">
        <HistoryButtons editor={editor} canUndo={canUndo} canRedo={canRedo} />
      </div>
    </div>
  );
}

function ToolbarNarrowOverflow({
  scrollRef,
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
}: ToolbarRailProps & {
  scrollRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <ScrollShadow
      ref={scrollRef}
      orientation="horizontal"
      size={20}
      data-toolbar-overflow=""
      className="flex w-full min-w-0 flex-nowrap items-center gap-x-1.5 overflow-x-auto overscroll-x-contain px-2 py-1 [scrollbar-width:thin]"
    >
      <div className="flex shrink-0 items-center gap-0.5">
        <EditorBlockTypeMenu />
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
      {selection.block === 'code' ? (
        <div className="flex shrink-0">
          <CodeLanguageMenu editor={editor} language={selection.codeLanguage} />
        </div>
      ) : null}
      <div className="flex shrink-0 items-center gap-0.5">
        <FormatButtons
          editor={editor}
          selection={selection}
          include={['strikethrough', 'code']}
        />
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
        showUndo={false}
      />
    </ScrollShadow>
  );
}
