import {
  $getPendingSuggestions,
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
  deleteComment,
  deleteCommentThread,
  Editor,
  focusCommentThread,
  getActiveComment,
  getCommentThreads,
  getPendingSuggestions,
  type ProposeOptions,
  proposeEdits,
  proposeSelectionEdit,
  rejectAllSuggestions,
  rejectSuggestion,
  replyToComment,
  type SuggestedBlockType,
  type SuggestedEdit,
  type SuggestionSummary,
  SuggestionsPanel,
  setActiveComment,
  useComments,
  usePendingSuggestions,
} from 'heroui-editor';
import { editor, save, show } from './your-app.ts';

// #region CommentsPanel CommentsPanelProps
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
  // #region getCommentThreads CommentThread CommentEntry
  for (const { quote, comments } of getCommentThreads(editor))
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

// #region SuggestionsPanel SuggestionsPanelProps
export const suggestions = <SuggestionsPanel editor={editor} />;
// #endregion

// #region usePendingSuggestions
export function OpenSuggestions() {
  const { length } = usePendingSuggestions({ editor });
  return <span>{length} to review</span>;
}
// #endregion

export function propose() {
  // #region proposeEdits ProposeOptions
  const options: ProposeOptions = { idPrefix: 'ai' };
  proposeEdits(
    editor,
    [{ type: 'replace', targetText: 'very good', text: 'excellent' }],
    options
  );
  // #endregion
  // #region SuggestedEdit SuggestedBlockType
  const type: SuggestedBlockType = 'h2';
  const heading: SuggestedEdit = {
    type: 'insertBlock',
    text: 'Next steps',
    blockType: type,
  };
  proposeEdits(editor, [heading]);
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
  // #region $getPendingSuggestions
  const count = editor.read(() => $getPendingSuggestions().length);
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
  // #region rejectAllSuggestions
  rejectAllSuggestions(editor);
  // #endregion
  return count;
}
