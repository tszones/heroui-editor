import type { BaseSelection, LexicalEditor } from 'lexical';
import { ImagePlus, Link2, Minus, Search } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import { supportsBlock } from './block-support.ts';
import { EditorFindPanel } from './find-replace.tsx';
import type { useFirstMessages } from './first-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import { insertHorizontalRule } from './horizontal-rule.ts';
import { IconButton } from './icon-button.tsx';
import { openLink } from './link-command.ts';
import { LinkEditor } from './link-editor.tsx';
import { captureSelection } from './link-url.ts';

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
  commands: ReturnType<typeof useFirstMessages>['commands'];
  linkOpen: boolean;
  linkSelection: RefObject<BaseSelection | null>;
  setLinkOpen: (update: (open: boolean) => boolean) => void;
  divider?: boolean;
}) {
  return (
    <>
      {isFormatAllowed(editor, 'link') ? (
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
      ) : null}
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
