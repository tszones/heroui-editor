import type { CommentThread } from './comment-types.ts';
import { createEntityId } from './entity-id.ts';

export function makeCommentThread(input: {
  id?: string;
  content: string;
  quote: string;
  author?: string;
  timestamp?: string;
}): CommentThread {
  const timestamp = input.timestamp ?? new Date().toISOString();
  const author = input.author?.trim() || 'You';
  return {
    id: input.id ?? createEntityId('comment'),
    quote: input.quote,
    createdAt: timestamp,
    comments: [
      {
        id: createEntityId('reply'),
        author,
        content: input.content.trim(),
        timestamp,
      },
    ],
  };
}
