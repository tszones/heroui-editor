import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  COMMAND_PRIORITY_LOW,
  KEY_ESCAPE_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { type ReactNode, useCallback, useState } from 'react';
import { AnchoredPanel, type AnchoredPanelProps } from './anchored-panel.tsx';
import type { CommentItem } from './comment-threads.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { returnToEditor } from './selection-toolbar-session.ts';
import { type CommentsState, useComments } from './use-comments.ts';

function markRect(editor: LexicalEditor, id: string): DOMRect | null {
  const marks = editor
    .getRootElement()
    ?.querySelectorAll(`[data-heroui-comment-id="${CSS.escape(id)}"]`);
  const lines = [...(marks ?? [])].flatMap((mark) => [
    ...mark.getClientRects(),
  ]);
  return lines.at(-1) ?? null;
}

export interface CommentPopoverProps
  extends Pick<AnchoredPanelProps, 'className' | 'placement' | 'align'> {
  children: (thread: CommentItem, comments: CommentsState) => ReactNode;
}

/**
 * The thread at the caret, open beside its text. Click a comment to open it;
 * with the keyboard move the caret into one and press F6. Escape closes it.
 */
export function CommentPopover({ children, ...props }: CommentPopoverProps) {
  const [editor] = useLexicalComposerContext();
  const { comments: labels } = useEditorMessages();
  const comments = useComments();
  const { activeId } = comments;
  const [dismissed, setDismissed] = useState<string | null>(null);
  if (dismissed && dismissed !== activeId) setDismissed(null);
  const thread = comments.threads.find(({ id }) => id === activeId);
  const isOpen = thread && !thread.isLost && dismissed !== thread.id;
  const listen = useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;
      const click = editor.registerRootListener((root, previous) => {
        const reopen = () => setDismissed(null);
        previous?.removeEventListener('click', reopen);
        root?.addEventListener('click', reopen);
      });
      const escape = editor.registerCommand(
        KEY_ESCAPE_COMMAND,
        (event) => {
          if (!element.dataset.open) return false;
          event.preventDefault();
          setDismissed(element.dataset.open);
          return true;
        },
        COMMAND_PRIORITY_LOW
      );
      return () => {
        click();
        escape();
      };
    },
    [editor]
  );
  return (
    <>
      <span ref={listen} hidden data-open={isOpen ? thread.id : undefined} />
      {isOpen ? (
        <AnchoredPanel
          {...props}
          editor={editor}
          anchorId={thread.id}
          getRect={() => markRect(editor, thread.id)}
          aria-label={labels.threadLabel}
          onEscape={() => {
            setDismissed(thread.id);
            returnToEditor(editor);
          }}
        >
          {children(thread, comments)}
        </AnchoredPanel>
      ) : null}
    </>
  );
}
