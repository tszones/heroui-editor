import {
  $readPendingSuggestions,
  acceptAll,
  acceptAllSuggestions,
  acceptSuggestion,
  type CommentActions,
  type CommentInput,
  type CommentItem,
  CommentPopover,
  CommentRail,
  CommentReply,
  CommentsPanel,
  type CommentThread,
  CommentTime,
  type CreateCommentInput,
  createCommentThread,
  type DiffBlockType,
  type DiffEdit,
  type DiffInput,
  DiffReviewPanel,
  deleteComment,
  deleteCommentThread,
  Editor,
  type EditsDiffInput,
  focusCommentThread,
  getActiveComment,
  getPendingSuggestions,
  proposeDiff,
  proposeEdits,
  proposeSelectionEdit,
  readCommentThreads,
  rejectAll,
  rejectAllSuggestions,
  rejectSuggestion,
  replyToComment,
  type SuggestionSummary,
  SuggestionsPanel,
  setActiveComment,
  type TextDiffInput,
  useComments,
} from 'heroui-editor';
import { editor, save, show } from './your-app.ts';

// #region CommentsPanel
export const comments = <CommentsPanel editor={editor} author="Nora" />;
// #endregion

// #region CommentPopover CommentPopoverProps CommentItem
export const editorWithThreads = (
  <Editor comments>
    <CommentPopover>
      {({ quote, comments }) => (
        <div className="bg-overlay p-3">
          {quote}: {comments[0].content}
        </div>
      )}
    </CommentPopover>
  </Editor>
);
// #endregion

// #region CommentRail CommentRailProps
const isMine = ({ comments }: CommentItem) => comments[0].author === 'Nora';

export const editorWithMargin = (
  <Editor comments>
    <CommentRail aria-label="My comments" filter={isMine}>
      {({ comments }) => <p>{comments[0].content}</p>}
    </CommentRail>
  </Editor>
);
// #endregion

// #region CommentReply
export const reply = <CommentReply onReply={(content) => save(content)} />;
// #endregion

// #region CommentTime
export const time = <CommentTime timestamp="2026-12-22T09:30:00Z" />;
// #endregion

// #region useComments CommentsState
export function OpenComments() {
  const { threads, select } = useComments({ editor });
  return threads
    .filter(({ isResolved }) => !isResolved)
    .map(({ id, quote }) => (
      <button key={id} type="button" onClick={() => select(id)}>
        {quote}
      </button>
    ));
}
// #endregion

// #region CommentActions
export function ResolveButton({
  id,
  resolve,
}: CommentActions & { id: string }) {
  return (
    <button type="button" onClick={() => resolve(id)}>
      Resolve
    </button>
  );
}
// #endregion

export function commentCommands(thread: CommentThread) {
  // #region createCommentThread CreateCommentInput
  const question: CreateCommentInput = { content: 'Source?', author: 'Nora' };
  createCommentThread(editor, question);
  // #endregion
  // #region readCommentThreads CommentThread CommentEntry
  for (const { quote, comments } of readCommentThreads(editor))
    show([quote, ...comments.map(({ content }) => content)]);
  // #endregion
  // #region replyToComment CommentInput
  const answer: CommentInput = { content: 'Page 12.', author: 'Lee' };
  replyToComment(editor, thread.id, answer);
  // #endregion
  // #region deleteComment
  deleteComment(editor, thread.id, thread.comments[0].id);
  // #endregion
  // #region deleteCommentThread
  deleteCommentThread(editor, thread.id);
  // #endregion
  // #region focusCommentThread
  focusCommentThread(editor, thread.id);
  // #endregion
  // #region setActiveComment
  setActiveComment(editor, thread.id);
  // #endregion
  // #region getActiveComment
  show(getActiveComment(editor));
  // #endregion
}

// #region SuggestionsPanel
export const suggestions = <SuggestionsPanel editor={editor} />;
// #endregion

// #region DiffReviewPanel
export const changes = <DiffReviewPanel editor={editor} />;
// #endregion

export function propose() {
  // #region proposeEdits
  proposeEdits(editor, [
    { type: 'replace', targetText: 'very good', text: 'excellent' },
  ]);
  // #endregion
  // #region DiffEdit DiffBlockType
  const type: DiffBlockType = 'h2';
  const heading: DiffEdit = {
    type: 'insertBlock',
    text: 'Next steps',
    blockType: type,
  };
  proposeEdits(editor, [heading]);
  // #endregion
  // #region proposeDiff DiffInput TextDiffInput
  const rewrite: TextDiffInput = { oldText: 'Hi all', newText: 'Hello team' };
  const input: DiffInput = rewrite;
  proposeDiff(editor, input);
  // #endregion
  // #region EditsDiffInput
  const list: EditsDiffInput = {
    edits: [{ type: 'delete', targetText: 'basically ' }],
    idPrefix: 'ai',
  };
  proposeDiff(editor, list);
  // #endregion
  // #region proposeSelectionEdit
  proposeSelectionEdit(editor, 'a clearer sentence');
  // #endregion
}

export function resolve({ id }: SuggestionSummary) {
  // #region getPendingSuggestions SuggestionSummary SuggestionChange SuggestionScope SuggestionStatus
  for (const { change, oldText, newText } of getPendingSuggestions(editor))
    show(`${change}: ${oldText} → ${newText}`);
  // #endregion
  // #region $readPendingSuggestions
  const count = editor.read(() => $readPendingSuggestions().length);
  // #endregion
  // #region acceptSuggestion
  acceptSuggestion(editor, id);
  // #endregion
  // #region rejectSuggestion
  rejectSuggestion(editor, id);
  // #endregion
  // #region acceptAllSuggestions
  acceptAllSuggestions(editor);
  // #endregion
  // #region acceptAll
  acceptAll(editor);
  // #endregion
  // #region rejectAllSuggestions
  rejectAllSuggestions(editor);
  // #endregion
  // #region rejectAll
  rejectAll(editor);
  // #endregion
  return count;
}
