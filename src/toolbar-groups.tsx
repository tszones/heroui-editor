import type { BaseSelection, LexicalEditor } from 'lexical';
import { ImagePlus, Link2, Minus, Search } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import { supportsBlock } from './block-support.ts';
import type { useEditorMessages } from './editor-messages.tsx';
import { EditorFindPanel } from './find-replace.tsx';
import { insertHorizontalRule } from './horizontal-rule.ts';
import { IconButton } from './icon-button.tsx';
import { openLink } from './link-command.ts';
import { LinkEditor } from './link-editor.tsx';
import { captureSelection } from './link-url.ts';
import { HistoryButtons } from './toolbar-controls.tsx';

export function ToolbarDivider() {
  return <span aria-hidden="true" className="h-5 w-px shrink-0 bg-separator" />;
}

export function DocumentActions({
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
        shortcut="link"
        onPress={() => {
          if (!linkOpen && openLink(editor)) return;
          if (!linkOpen) linkSelection.current = captureSelection(editor);
          setLinkOpen((open) => !open);
        }}
      />
      {divider && supportsBlock(editor, 'divider') ? (
        <IconButton
          label={commands.divider}
          icon={Minus}
          onPress={() => insertHorizontalRule(editor)}
        />
      ) : null}
    </>
  );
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
      <EditorFindPanel />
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
  return (
    <IconButton label={label} icon={Search} shortcut="find" onPress={onPress} />
  );
}
