import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { $getRoot, HISTORY_PUSH_TAG } from 'lexical';
import { type ReactNode, useSyncExternalStore } from 'react';
import { applyBlockType } from './block-commands.ts';
import type { BlockType } from './blocks.ts';
import { importMarkdown } from './document-io.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { EditorPanel } from './editor-panel.tsx';
import { $isEmptyDocument } from './empty-document.ts';
import { returnToEditor } from './selection-toolbar-session.ts';

export interface EmptyDocumentActions {
  /** Turns the first line into this kind of block and starts writing. */
  start: (type: BlockType) => void;
  /** Writes Markdown and puts the caret at the end. One undo takes it back. */
  fill: (markdown: string) => void;
  /** Reads a Markdown or text file. `false` when it is something else. */
  open: (file: File) => Promise<boolean>;
}

const MAX_BYTES = 2 * 1024 * 1024;
const isText = ({ name, type }: File) =>
  /^text\/(plain|markdown)$/.test(type) || /\.(md|markdown|txt)$/i.test(name);

function useIsEmpty(): boolean {
  const [editor] = useLexicalComposerContext();
  return useSyncExternalStore(
    (notify) => editor.registerUpdateListener(notify),
    () => editor.getEditorState().read($isEmptyDocument),
    () => false
  );
}

/**
 * Something to start from while the document is empty. It leaves with the
 * first word and comes back when everything is deleted.
 */
export function EmptyDocument({
  className,
  children,
}: {
  className?: string;
  children: (actions: EmptyDocumentActions) => ReactNode;
}) {
  const [editor] = useLexicalComposerContext();
  const { empty } = useEditorMessages();
  const isEditable = useLexicalEditable();
  const isEmpty = useIsEmpty();
  if (!isEmpty || !isEditable) return null;
  const fill = (markdown: string) => {
    // A step of its own, so undo brings the empty page back.
    editor.update(() => {}, { discrete: true, tag: HISTORY_PUSH_TAG });
    importMarkdown(editor, markdown);
    editor.update(() => $getRoot().selectEnd());
    returnToEditor(editor);
  };
  return (
    <EditorPanel side="float" aria-label={empty.label} className={className}>
      {children({
        start: (type) => {
          editor.update(() => $getRoot().selectStart(), { discrete: true });
          applyBlockType(editor, type);
          returnToEditor(editor);
        },
        fill,
        open: async (file) => {
          if (!isText(file) || file.size > MAX_BYTES) return false;
          fill(await file.text());
          return true;
        },
      })}
    </EditorPanel>
  );
}
