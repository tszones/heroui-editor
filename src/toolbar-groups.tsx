import { ToggleButton, Tooltip } from '@heroui/react';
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
import type { ReactNode, RefObject } from 'react';
import { applyBlockType, toggleInlineFormat } from './block-commands.ts';
import { blockSpec } from './block-registry.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { FindReplace } from './find-replace.tsx';
import { insertHorizontalRule } from './horizontal-rule.ts';
import { openLink } from './link-command.ts';
import { LinkEditor } from './link-editor.tsx';
import { captureSelection } from './link-url.ts';
import { HistoryButtons, IconButton } from './toolbar-controls.tsx';
import type { SelectionState } from './use-selection-state.ts';

const iconClassName = 'size-4';

const inlineFormats: Array<{
  format: InlineFormat;
  icon: LucideIcon;
  shortcut: string;
}> = [
  { format: 'bold', icon: Bold, shortcut: '⌘/Ctrl B' },
  { format: 'italic', icon: Italic, shortcut: '⌘/Ctrl I' },
  { format: 'underline', icon: Underline, shortcut: '⌘/Ctrl U' },
  { format: 'strikethrough', icon: Strikethrough, shortcut: '⌘/Ctrl ⇧ S' },
  { format: 'code', icon: Code, shortcut: '⌘/Ctrl E' },
];

export function FormatButtons({
  editor,
  selection,
  include,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
  include?: readonly InlineFormat[];
}) {
  const { formats } = useEditorMessages();
  const shown = include
    ? inlineFormats.filter((item) => include.includes(item.format))
    : inlineFormats;

  return (
    <>
      {shown.map(({ format, icon: Icon, shortcut }) => (
        <Tooltip key={format} delay={600}>
          <ToggleButton
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={formats[format]}
            isSelected={selection[format]}
            className="size-8 min-w-8 rounded-md"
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
  divider = true,
}: {
  editor: LexicalEditor;
  commands: ReturnType<typeof useEditorMessages>['commands'];
  linkOpen: boolean;
  linkSelection: RefObject<BaseSelection | null>;
  setLinkOpen: (update: (open: boolean) => boolean) => void;
  divider?: boolean;
}) {
  return (
    <>
      <IconButton
        label={commands.link}
        icon={Link2}
        onPress={() => {
          if (!linkOpen && openLink(editor)) return;
          if (!linkOpen) linkSelection.current = captureSelection(editor);
          setLinkOpen((open) => !open);
        }}
      />
      {divider ? (
        <IconButton
          label={commands.divider}
          icon={Minus}
          onPress={() => insertHorizontalRule(editor)}
        />
      ) : null}
    </>
  );
}

const listTypes = ['bullet', 'number'] as const satisfies readonly BlockType[];

/** Bulleted and numbered lists. The block menu also offers them; this row keeps both on screen. */
export function ListButtons({
  editor,
  block,
}: {
  editor: LexicalEditor;
  block: BlockType;
}) {
  const { blocks } = useEditorMessages();
  return (
    <>
      {listTypes.map((id) => {
        const spec = blockSpec(id);
        if (!spec) return null;
        const Icon = spec.icon;
        return (
          <Tooltip key={id} delay={600}>
            <ToggleButton
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label={blocks[id]}
              isSelected={block === id}
              className="size-8 min-w-8 rounded-md"
              onPress={() => applyBlockType(editor, id)}
            >
              <Icon className="size-4" />
            </ToggleButton>
            <Tooltip.Content>{blocks[id]}</Tooltip.Content>
          </Tooltip>
        );
      })}
    </>
  );
}

export function ToolbarDivider() {
  return <span aria-hidden="true" className="h-5 w-px shrink-0 bg-separator" />;
}

export function HistoryControls({
  editor,
  commands,
  canUndo,
  canRedo,
  linkOpen,
  linkSelection,
  setLinkOpen,
  divider = true,
  showUndo = true,
}: {
  editor: LexicalEditor;
  commands: ReturnType<typeof useEditorMessages>['commands'];
  canUndo: boolean;
  canRedo: boolean;
  linkOpen: boolean;
  linkSelection: RefObject<BaseSelection | null>;
  setLinkOpen: (update: (open: boolean) => boolean) => void;
  divider?: boolean;
  showUndo?: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {showUndo ? (
        <HistoryButtons editor={editor} canUndo={canUndo} canRedo={canRedo} />
      ) : null}
      <DocumentActions
        editor={editor}
        commands={commands}
        linkOpen={linkOpen}
        linkSelection={linkSelection}
        setLinkOpen={setLinkOpen}
        divider={divider}
      />
    </div>
  );
}

export function ToolbarOverlays({
  editor,
  builtInImage,
  imageDialog,
  linkOpen,
  linkSelection,
  linkUrl,
  setLinkOpen,
  linkEdge = 'top',
}: {
  editor: LexicalEditor;
  builtInImage: boolean;
  imageDialog: ReactNode;
  linkOpen: boolean;
  linkSelection: RefObject<BaseSelection | null>;
  linkUrl: string | null;
  setLinkOpen: (open: boolean) => void;
  linkEdge?: 'top' | 'bottom';
}) {
  return (
    <>
      {builtInImage ? imageDialog : null}
      <FindReplace />
      {linkOpen ? (
        <LinkEditor
          editor={editor}
          url={linkUrl}
          selection={linkSelection.current}
          edge={linkEdge}
          onClose={() => setLinkOpen(false)}
        />
      ) : null}
    </>
  );
}

export function ToolbarImageButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return <IconButton label={label} icon={ImagePlus} onPress={onPress} />;
}

export function ToolbarSearchButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return <IconButton label={label} icon={Search} onPress={onPress} />;
}
