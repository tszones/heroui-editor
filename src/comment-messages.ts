import { first } from './first-texts.ts';

export interface CommentMessages {
  add: string;
  panelTitle: string;
  placeholder: string;
  post: string;
  replyPlaceholder: string;
  reply: string;
  cancel: string;
  delete: string;
  deleteThread: string;
  confirmDelete: string;
  confirmDeleteThread: string;
  deleted: string;
  empty: string;
  collapse: string;
  expand: string;
  replyLabel: string;
  threadLabel: string;
  goToComment: string;
  deleteCommentAria: string;
  moreReplies: string;
  resolve: string;
  reopen: string;
  open: string;
  resolved: string;
  all: string;
  show: string;
  none: string;
  lost: string;
  you: string;
}

export const commentMessages: CommentMessages = {
  add: 'Comment',
  panelTitle: 'Comments',
  ...first.comments,
  post: 'Post',
  replyPlaceholder: 'Reply',
  reply: 'Reply',
  cancel: 'Cancel',
  delete: 'Delete',
  deleteThread: 'Delete thread',
  confirmDelete: 'Delete this comment?',
  confirmDeleteThread: 'Delete this thread and its highlight?',
  deleted: 'Comment deleted',
  empty: 'Select text and choose Comment to start a thread.',
  collapse: 'Collapse comments',
  expand: 'Expand comments',
  replyLabel: 'Reply to comment',
  threadLabel: 'Comment thread',
  goToComment: 'Go to comment on {quote}',
  deleteCommentAria: 'Delete comment by {author}',
  moreReplies: '{count} more',
  resolve: 'Resolve',
  reopen: 'Reopen',
  open: 'Open',
  resolved: 'Resolved',
  all: 'All',
  show: 'Show comments',
  none: 'No comments here.',
  lost: 'The text was deleted',
  /** Signs comments when the host names no author. */
  you: 'You',
};
