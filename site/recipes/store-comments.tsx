import type { CommentThread } from 'heroui-editor';
import type { SerializedEditorState } from 'heroui-editor/runtime';
import { useState } from 'react';
import { CommentList } from '../../examples/recipes/components/comment-list.tsx';
import { ReviewEditor } from '../../examples/recipes/components/review-editor.tsx';
import { readComments } from '../../examples/recipes/lib/read-comments.ts';
import { useMessages } from '../i18n/provider.tsx';
import {
  documentOf,
  heading,
  type Json,
  p,
  text,
} from '../reader/json-blocks.ts';
import { answer } from './in-page-server.ts';

type Sample = ReturnType<typeof useMessages>['recipeDemo']['comments'];

const commented = (thread: CommentThread, words: string): Json => ({
  type: 'heroui-comment-mark',
  version: 1,
  thread,
  children: [text(words)],
});

function sampleNote({ sample, author }: Sample): SerializedEditorState {
  const written = '2026-12-01T09:00:00.000Z';
  const first = { id: 'first', author, content: sample.comment };
  const thread = {
    id: 'sample',
    quote: sample.quote,
    createdAt: written,
    comments: [{ ...first, timestamp: written }],
  };
  return documentOf(
    heading(1, sample.title),
    p(sample.before, commented(thread, sample.quote), sample.after)
  );
}

export default function CommentsDemo() {
  const { comments: copy, autosave } = useMessages().recipeDemo;
  const [note] = useState(() => ({ content: sampleNote(copy), version: 1 }));
  const [saved, setSaved] = useState(() => readComments(note.content));
  return (
    <div className="flex flex-col gap-6">
      <ReviewEditor
        id="demo"
        note={note}
        author={copy.you}
        labels={autosave}
        send={(_id, { content, version }) =>
          answer(() => {
            setSaved(readComments(content));
            return { version: version + 1 };
          })
        }
      />
      <section aria-label={copy.stored}>
        <h3 className="text-sm font-medium">{copy.stored}</h3>
        <CommentList comments={saved} />
      </section>
    </div>
  );
}
