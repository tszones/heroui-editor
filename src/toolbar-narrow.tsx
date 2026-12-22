import { ScrollShadow } from '@heroui/react';
import type { RefObject } from 'react';
import { useRef } from 'react';
import { AlignmentMenu, IndentButtons } from './block-format-controls.tsx';
import { EditorBlockTypeMenu } from './block-select.tsx';
import { CommandButtons } from './defined-commands.tsx';
import { CodeLanguageMenu } from './document-parts-on-demand.tsx';
import { openFind } from './find-command.ts';
import { FormatButtons } from './format-buttons.tsx';
import { InsertMenu } from './insert-button.tsx';
import { MoreFormats } from './more-formats.tsx';
import { OutlineMenu } from './outline-menu.tsx';
import { TableControl } from './table-control.tsx';
import { TextStyleControls } from './text-style-controls.tsx';
import { HistoryButtons } from './toolbar-controls.tsx';
import {
  HistoryControls,
  ToolbarDivider,
  ToolbarImageButton,
  ToolbarSearchButton,
} from './toolbar-groups.tsx';
import { ListButtons } from './toolbar-list-buttons.tsx';
import type { ToolbarRailProps } from './toolbar-rail.tsx';
import { useToolbarWheel } from './toolbar-scroll.tsx';

/**
 * The toolbar on a phone. Wrapping every control squeezes a fixed-height editor
 * down to nothing, so the first row keeps bold, lists and undo on screen and
 * the rest is one row that swipes, with a fade at its edges.
 */
export function ToolbarNarrowLayout(props: ToolbarRailProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useToolbarWheel(scrollRef);
  return (
    <div
      data-toolbar-narrow=""
      className="hidden w-full min-w-0 flex-col [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:@max-[30rem]/toolbar:flex"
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
    <ScrollShadow
      hideScrollBar
      orientation="horizontal"
      size={20}
      data-toolbar-core=""
      className="flex w-full min-w-0 flex-nowrap items-center overflow-x-auto overscroll-x-contain px-1 py-1"
    >
      <FormatButtons
        editor={editor}
        selection={selection}
        include={['bold', 'italic', 'underline']}
      />
      <ListButtons editor={editor} block={selection.block} />
      <HistoryButtons editor={editor} canUndo={canUndo} canRedo={canRedo} />
    </ScrollShadow>
  );
}

/** Text styles, alignment and indent. */
function StyleControls({
  editor,
  selection,
}: Pick<ToolbarRailProps, 'editor' | 'selection'>) {
  return (
    <>
      <div className="flex shrink-0 items-center gap-0.5">
        <TextStyleControls editor={editor} selection={selection} />
        <MoreFormats editor={editor} selection={selection} />
      </div>
      <ToolbarDivider />
      <div className="flex shrink-0 items-center gap-0.5">
        <AlignmentMenu editor={editor} alignment={selection.alignment} />
        <IndentButtons editor={editor} indent={selection.indent} />
      </div>
    </>
  );
}

function BlockItems({ editor }: Pick<ToolbarRailProps, 'editor'>) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <EditorBlockTypeMenu />
      <InsertMenu editor={editor} />
      <CommandButtons />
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
      hideScrollBar
      size={20}
      data-toolbar-overflow=""
      className="flex w-full min-w-0 flex-nowrap items-center gap-x-1.5 overflow-x-auto overscroll-x-contain px-2 py-1"
    >
      <BlockItems editor={editor} />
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
      <StyleControls editor={editor} selection={selection} />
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
