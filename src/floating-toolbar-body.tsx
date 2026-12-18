import type { BaseSelection, LexicalEditor } from 'lexical';
import { createCommentThread } from './comment-commands.ts';
import { CommentComposer } from './comment-composer.tsx';
import { FloatingToolbarPanel } from './floating-toolbar-panel.tsx';
import { LinkInput } from './link-input.tsx';
import { $readLinkUrl, captureSelection } from './link-url.ts';

type LinkDraft = { selection: BaseSelection | null; url: string | null };
type CommentDraft = { selection: BaseSelection | null };

export function FloatingToolbarBody({
  apply,
  comment,
  commentAuthor,
  comments,
  editor,
  link,
  setComment,
  setLink,
}: {
  apply: (url: string | null) => void;
  comment: CommentDraft | null;
  commentAuthor?: string;
  comments: boolean;
  editor: LexicalEditor;
  link: LinkDraft | null;
  setComment: (value: CommentDraft | null) => void;
  setLink: (value: LinkDraft | null) => void;
}) {
  if (comment) {
    return (
      <CommentComposer
        onSubmit={(content) => {
          createCommentThread(editor, {
            content,
            author: commentAuthor,
            selection: comment.selection,
          });
          setComment(null);
        }}
        onCancel={() => {
          setComment(null);
          editor.focus();
        }}
      />
    );
  }
  if (link) {
    return (
      <LinkInput
        initialUrl={link.url}
        onApply={apply}
        onRemove={() => apply(null)}
        onCancel={() => {
          setLink(null);
          editor.focus();
        }}
      />
    );
  }
  return (
    <FloatingToolbarPanel
      onLink={() => {
        setLink({
          selection: captureSelection(editor),
          url: editor.getEditorState().read($readLinkUrl),
        });
      }}
      onComment={
        comments
          ? () => {
              setLink(null);
              setComment({ selection: captureSelection(editor) });
            }
          : undefined
      }
    />
  );
}
