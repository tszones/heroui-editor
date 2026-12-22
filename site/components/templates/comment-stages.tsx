import type { ComposerMessage } from 'heroui-editor/blocks';
import { useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { CommentBox } from '../../registry/comment-box.tsx';
import {
  type Comment,
  CommentAvatar,
  CommentEntry,
} from '../../registry/comment-entry.tsx';
import { CommentPlain } from '../../registry/comment-plain.tsx';
import { CommentThread } from '../../registry/comment-thread.tsx';
import { plainDocument } from './chat-thread.tsx';
import { usePeople } from './use-people.ts';

const MINUTE = 60_000;

/** Comments that were there before the visitor, and the ones they add. */
function useComments(
  start: readonly { from: string; text: string }[],
  /** How long ago each one was written, in minutes. */
  ages: readonly number[],
  you: string
) {
  const [comments, setComments] = useState<Comment[]>(() =>
    start.map(({ from, text }, index) => ({
      id: `${from}-${index}`,
      author: from,
      createdAt: Date.now() - ages[index] * MINUTE,
      document: plainDocument(text),
    }))
  );
  const create = ({ document, attachments }: ComposerMessage): Comment => ({
    id: crypto.randomUUID(),
    author: you,
    createdAt: Date.now(),
    document,
    attachments,
  });
  return {
    comments,
    append: (message: ComposerMessage) =>
      setComments((all) => [...all, create(message)]),
    prepend: (message: ComposerMessage) =>
      setComments((all) => [create(message), ...all]),
  };
}

const scroller =
  'min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] max-md:overflow-visible';

export function CommentDiscussion() {
  const { discussion: t, you } = useMessages().templateStyles.comments;
  const { comments, append } = useComments(t.comments, [190, 42, 12], you);
  const searchPeople = usePeople();
  return (
    <div className={scroller}>
      <div className="mx-auto flex max-w-[44rem] flex-col gap-7 px-5 py-9">
        <h3 className="text-xl font-semibold tracking-tight">{t.title}</h3>
        {comments.map((comment) => (
          <CommentEntry key={comment.id} comment={comment} />
        ))}
        <div className="flex gap-3">
          <CommentAvatar author={you} className="mt-1.5 size-8" />
          <div className="min-w-0 flex-1">
            <CommentBox
              draft="templates-comment"
              label={t.label}
              placeholder={t.placeholder}
              searchPeople={searchPeople}
              sendLabel={t.send}
              onSend={append}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CommentMargin() {
  const { thread: t, you } = useMessages().templateStyles.comments;
  const { comments, append } = useComments(t.comments, [65, 18, 9], you);
  return (
    <div className={scroller}>
      <div className="mx-auto grid max-w-[60rem] gap-8 px-5 py-9 md:grid-cols-[minmax(0,1fr)_22rem] md:px-9">
        <div className="flex flex-col gap-4 text-[1.0625rem] leading-7">
          <h3 className="text-xl font-semibold tracking-tight">{t.title}</h3>
          <p>
            {t.before}
            <mark className="rounded-sm bg-warning-soft px-0.5 text-inherit">
              {t.marked}
            </mark>
            {t.after}
          </p>
          <p>{t.more}</p>
        </div>
        <CommentThread
          author={{ author: you }}
          comments={comments}
          draft="templates-reply"
          label={t.label}
          placeholder={t.placeholder}
          onSend={append}
        />
      </div>
    </div>
  );
}

export function CommentArticle() {
  const { article: t, you } = useMessages().templateStyles.comments;
  const { comments, prepend } = useComments(
    t.comments,
    [1500, 4400, 8700],
    you
  );
  return (
    <div className={scroller}>
      <div className="mx-auto max-w-[38rem] px-5 py-10">
        <CommentPlain
          comments={comments}
          draft="templates-article"
          label={t.label}
          placeholder={t.placeholder}
          sendLabel={t.send}
          onSend={prepend}
        />
      </div>
    </div>
  );
}
