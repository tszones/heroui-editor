import type { CommentThread } from 'heroui-editor';
import type { SerializedEditorState } from 'heroui-editor/runtime';

export type SavedComment = {
  id: string;
  thread_id: string;
  /** The words it was written about. */
  quote: string;
  author: string;
  content: string;
  resolved: boolean;
  created_at: string;
};

type Json = { type: string; thread?: CommentThread; children?: Json[] };

/** The editor keeps each thread on the words it belongs to. */
function readThreads({ root }: SerializedEditorState): CommentThread[] {
  // Threads whose words were deleted move here.
  const { herouiLostComments = [] } = (root.$ ?? {}) as {
    herouiLostComments?: CommentThread[];
  };
  const threads = new Map(herouiLostComments.map((lost) => [lost.id, lost]));
  function visit(node: Json) {
    if (node.type === 'heroui-comment-mark' && node.thread)
      threads.set(node.thread.id, node.thread);
    node.children?.forEach(visit);
  }
  visit(root);
  return [...threads.values()];
}

export function readComments(content: SerializedEditorState): SavedComment[] {
  return readThreads(content).flatMap(({ id, quote, resolved, comments }) =>
    comments
      .filter(({ deleted }) => !deleted)
      .map((comment) => ({
        id: comment.id,
        thread_id: id,
        quote,
        author: comment.author,
        content: comment.content,
        resolved: Boolean(resolved),
        created_at: comment.timestamp,
      }))
  );
}
