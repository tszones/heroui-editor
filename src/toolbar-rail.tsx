import type { BaseSelection, LexicalEditor } from 'lexical';
import { supportsBlock } from './block-support.ts';
import { cn } from './cn.ts';
import { CommandButtons, hasCommands } from './defined-commands.tsx';
import type { ToolbarVariant } from './editor-config.ts';
import type { useFirstMessages } from './first-messages.tsx';
import { allowedFormats, type FormatId } from './format-access.ts';
import { useCoarsePointer, useMayBeCoarse } from './toolbar-fit.ts';
import { useToolbarKeysOnDemand } from './toolbar-keys-on-demand.ts';
import { ListButtons } from './toolbar-list-buttons.tsx';
import { ToolbarNarrowLayout } from './toolbar-narrow.tsx';
import {
  AlignmentMenu,
  BlockTypeMenu,
  CodeLanguageMenu,
  DividerButton,
  DocumentActions,
  FormatButtons,
  HistoryButtons,
  ImageButton,
  IndentButtons,
  InsertMenu,
  MoreFormats,
  OutlineMenu,
  SearchButton,
  TableControl,
  TextStyleControls,
} from './toolbar-parts.tsx';
import { ToolbarItem, ToolbarRow, ToolbarSeparator } from './toolbar-row.tsx';
import type { SelectionState } from './use-selection-state.ts';

export type ToolbarRailProps = {
  editor: LexicalEditor;
  selection: SelectionState;
  commands: ReturnType<typeof useFirstMessages>['commands'];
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
        <BlockTypeMenu />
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
          <ImageButton label={commands.insertImage} onPress={props.openImage} />
        </ToolbarItem>
      ) : null}
      <ToolbarItem name="search" priority={3}>
        <SearchButton editor={editor} />
      </ToolbarItem>
      <ToolbarItem name="outline" priority={2}>
        <OutlineMenu editor={editor} />
      </ToolbarItem>
      <ToolbarSeparator />
    </>
  );
}

function FormatItems({ editor, selection }: ToolbarRailProps) {
  const offers = (...ids: FormatId[]) => allowedFormats(editor, ids).length > 0;
  return (
    <>
      {selection.block === 'code' ? (
        <ToolbarItem name="language" priority={8}>
          <CodeLanguageMenu editor={editor} language={selection.codeLanguage} />
        </ToolbarItem>
      ) : null}
      {offers('bold', 'italic', 'underline') ? (
        <ToolbarItem name="formats" priority={8}>
          <FormatButtons
            editor={editor}
            selection={selection}
            include={['bold', 'italic', 'underline']}
          />
        </ToolbarItem>
      ) : null}
      {offers('strikethrough', 'code') ? (
        <ToolbarItem name="more-formats" priority={3}>
          <FormatButtons
            editor={editor}
            selection={selection}
            include={['strikethrough', 'code']}
          />
        </ToolbarItem>
      ) : null}
      <ToolbarSeparator />
      {offers('fontFamily', 'fontSize', 'color', 'backgroundColor') ? (
        <ToolbarItem name="text-style" priority={3}>
          <TextStyleControls editor={editor} selection={selection} />
        </ToolbarItem>
      ) : null}
      <ToolbarItem name="rare-formats" priority={1}>
        <MoreFormats editor={editor} selection={selection} />
      </ToolbarItem>
      <ToolbarSeparator />
      {offers('alignment') ? (
        <ToolbarItem name="alignment" priority={2}>
          <AlignmentMenu editor={editor} alignment={selection.alignment} />
        </ToolbarItem>
      ) : null}
      <ToolbarItem name="indent" priority={1}>
        <IndentButtons editor={editor} indent={selection.indent} />
      </ToolbarItem>
      <ToolbarSeparator />
    </>
  );
}

function HistoryItem({ editor, canUndo, canRedo }: ToolbarRailProps) {
  return (
    <ToolbarItem name="history" priority={7}>
      <HistoryButtons editor={editor} canUndo={canUndo} canRedo={canRedo} />
    </ToolbarItem>
  );
}

function LinkItem({
  priority,
  ...props
}: ToolbarRailProps & { priority: number }) {
  return (
    <ToolbarItem name="link" priority={priority}>
      <DocumentActions
        editor={props.editor}
        commands={props.commands}
        linkOpen={props.linkOpen}
        linkSelection={props.linkSelection}
        setLinkOpen={props.setLinkOpen}
        divider={false}
      />
    </ToolbarItem>
  );
}

function DividerItem({ editor }: ToolbarRailProps) {
  if (!supportsBlock(editor, 'divider')) return null;
  return (
    <ToolbarItem name="divider" priority={1}>
      <DividerButton editor={editor} />
    </ToolbarItem>
  );
}

const compactBlocks = ['bullet', 'number', 'quote'] as const;
const mainFormats = ['bold', 'italic'] as const;
const otherFormats = ['underline', 'strikethrough', 'code'] as const;

function CompactFormats({
  include,
  ...props
}: ToolbarRailProps & { include: typeof mainFormats | typeof otherFormats }) {
  if (!allowedFormats(props.editor, include).length) return null;
  return (
    <ToolbarItem
      name={include === mainFormats ? 'formats' : 'more-formats'}
      priority={include === mainFormats ? 8 : 3}
    >
      <FormatButtons {...props} include={include} />
    </ToolbarItem>
  );
}

/**
 * On a phone the rarer formats come last, so headings, lists, quote and link
 * are on screen before the first swipe, and undo is right after them.
 */
function CompactItems(props: ToolbarRailProps) {
  const { editor, selection } = props;
  const swipes = useCoarsePointer();
  const lists = compactBlocks.some((id) => supportsBlock(editor, id));
  return (
    <>
      <ToolbarItem name="block" priority={9}>
        <BlockTypeMenu className="@max-[30rem]/toolbar:[&_svg+span]:hidden" />
      </ToolbarItem>
      <CompactFormats {...props} include={mainFormats} />
      {swipes ? null : <CompactFormats {...props} include={otherFormats} />}
      <ToolbarSeparator />
      {lists ? (
        <ToolbarItem name="lists" priority={8}>
          <ListButtons
            editor={editor}
            block={selection.block}
            include={compactBlocks}
          />
        </ToolbarItem>
      ) : null}
      <LinkItem {...props} priority={8} />
      <HistoryItem {...props} />
      {swipes ? <CompactFormats {...props} include={otherFormats} /> : null}
      <ToolbarItem name="search" priority={2}>
        <SearchButton editor={editor} />
      </ToolbarItem>
    </>
  );
}

const rowClassName = 'gap-x-1.5 px-2 py-1.5';

export function ToolbarRail(props: ToolbarRailProps) {
  const isCompact = props.variant === 'compact';
  const hasFinger = useMayBeCoarse();
  const keys = useToolbarKeysOnDemand(props.editor);
  return (
    <div
      {...keys}
      role="toolbar"
      aria-label={props.commands.formatting}
      className="@container/toolbar w-full min-w-0"
    >
      {isCompact ? (
        <ToolbarRow
          className={cn(rowClassName, '@max-[30rem]/toolbar:gap-x-1')}
        >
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
            <HistoryItem {...props} />
            <LinkItem {...props} priority={6} />
            <DividerItem {...props} />
          </ToolbarRow>
          {hasFinger ? <ToolbarNarrowLayout {...props} /> : null}
        </>
      )}
    </div>
  );
}
