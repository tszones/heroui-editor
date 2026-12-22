import type { SavedComment } from '../lib/read-comments';

export function CommentList({
  comments,
}: {
  comments: (SavedComment & { note_id?: string })[];
}) {
  return (
    <ul className="divide-y divide-separator">
      {comments.map(({ id, note_id, quote, author, content }) => (
        <li key={id} className="py-3">
          <p className="text-sm text-muted">{quote}</p>
          <p className="mt-1">
            <span className="font-medium">{author}</span> {content}
          </p>
          {note_id ? (
            <a href={`/reviews/${note_id}`} className="text-sm text-accent">
              {note_id}
            </a>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
