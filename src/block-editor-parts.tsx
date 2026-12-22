import type { Transformer } from '@lexical/markdown';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $setBlocksType } from '@lexical/selection';
import { mergeRegister } from '@lexical/utils';
import {
  $createParagraphNode,
  $getSelection,
  $isRangeSelection,
  $isRootOrShadowRoot,
  type AnyLexicalExtensionArgument,
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import type { LucideIcon } from 'lucide-react';
import {
  type ComponentType,
  type ReactNode,
  useCallback,
  useSyncExternalStore,
} from 'react';
import { EditorControl } from './editor-control.tsx';

/**
 * One kind of content for `BlockEditor`. It brings everything it needs, so a
 * block nobody imports leaves nothing behind in the app.
 */
export interface BlockKit {
  name: string;
  extensions?: readonly AnyLexicalExtensionArgument[];
  nodes?: readonly Klass<LexicalNode>[];
  /** Commands and shortcuts. Returns the cleanup. */
  register?: (editor: LexicalEditor) => () => void;
  /** Rules for typing and pasting Markdown, loaded after the page has drawn. */
  markdown?: () => Promise<readonly Transformer[]>;
  /** Toolbar buttons. */
  Tools?: ComponentType;
  /** Controls drawn over the text, inside its scroll area. */
  Layer?: ComponentType;
  /** Wraps the editor, for settings the block's parts read. */
  Provider?: ComponentType<{ children: ReactNode }>;
}

/** Follows a value of the document or selection. Return a primitive. */
export function useEditorValue<T extends string | number | boolean | null>(
  read: () => T
): T {
  const [editor] = useLexicalComposerContext();
  const subscribe = useCallback(
    (notify: () => void) =>
      mergeRegister(
        editor.registerUpdateListener(notify),
        editor.registerEditableListener(notify)
      ),
    [editor]
  );
  const snapshot = () => editor.getEditorState().read(read);
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

const never = () => false;

/** A button for a block's `Tools`. With `isActive` it is a toggle. */
export function BlockButton({
  label,
  icon: Icon,
  isActive,
  isDisabled = false,
  shortcut,
  onHoverStart,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  /** Reads the document, for example with `$getSelection`. */
  isActive?: () => boolean;
  isDisabled?: boolean;
  shortcut?: string;
  /** The moment to start a download the button will need. */
  onHoverStart?: () => void;
  onPress: (editor: LexicalEditor) => void;
}) {
  const [editor] = useLexicalComposerContext();
  const active = useEditorValue(isActive ?? never);
  return (
    <EditorControl
      control={label}
      label={label}
      isDisabled={isDisabled}
      isSelected={isActive ? active : undefined}
      onHoverStart={onHoverStart}
      onPress={() => {
        if (editor.isEditable()) onPress(editor);
      }}
      tooltip={
        shortcut ? (
          <>
            {label} <span className="text-muted">{shortcut}</span>
          </>
        ) : (
          label
        )
      }
    >
      <Icon className="size-4" />
    </EditorControl>
  );
}

/** The closest node around the caret that `matches` accepts. */
export function $blockAtSelection<T extends LexicalNode>(
  matches: (node: LexicalNode | null) => node is T
): T | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  let node: LexicalNode | null = selection.anchor.getNode();
  while (node && !$isRootOrShadowRoot(node)) {
    if (matches(node)) return node;
    node = node.getParent();
  }
  return null;
}

/** Turns the selected blocks into another kind, or back into text. */
export function toggleBlock(
  editor: LexicalEditor,
  isActive: () => boolean,
  convert: (selection: BaseSelection) => void
): void {
  editor.update(
    () => {
      const selection = $getSelection();
      if (!selection) return;
      if (isActive()) $setBlocksType(selection, $createParagraphNode);
      else convert(selection);
    },
    { tag: [HISTORY_PUSH_TAG, SKIP_SCROLL_INTO_VIEW_TAG] }
  );
}
