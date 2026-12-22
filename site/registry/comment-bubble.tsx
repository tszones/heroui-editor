'use client';

import { Button } from '@heroui/react';
import {
  CommentPopover,
  CommentReply,
  CommentTime,
  useEditorMessages,
} from 'heroui-editor';
import { Check, Trash2 } from 'lucide-react';

/** The whole conversation right below the words it is about. */
export function CommentBubble() {
  const { comments: labels } = useEditorMessages();
  return (
    <CommentPopover className="flex max-h-[min(24rem,60vh)] w-80 flex-col rounded-3xl border border-separator bg-overlay text-overlay-foreground shadow-overlay">
      {(thread, { canEdit, remove, reply, resolve }) => (
        <>
          <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3 pb-1 [scrollbar-width:thin]">
            {thread.comments
              .filter(({ deleted }) => !deleted)
              .map(({ id, author, content, timestamp }, index) => (
                <li
                  key={id}
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-5 ${index % 2 ? 'self-end bg-accent text-accent-foreground' : 'self-start bg-default text-default-foreground'}`}
                >
                  <p className="flex items-baseline gap-2 text-xs">
                    <span className="font-medium">{author}</span>
                    <CommentTime timestamp={timestamp} />
                  </p>
                  <p className="wrap-anywhere">{content}</p>
                </li>
              ))}
          </ul>
          {canEdit ? (
            <div className="flex items-center gap-1 p-2">
              <CommentReply
                className="min-w-0 flex-1"
                onReply={(content) => reply(thread.id, content)}
              />
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label={labels.resolve}
                className="size-9 min-w-9 rounded-full"
                onPress={() => resolve(thread.id)}
              >
                <Check aria-hidden="true" className="size-4" />
              </Button>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label={labels.deleteThread}
                className="size-9 min-w-9 rounded-full"
                onPress={() => remove(thread.id)}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </div>
          ) : null}
        </>
      )}
    </CommentPopover>
  );
}
