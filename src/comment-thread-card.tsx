import { AlertDialog, Button, TextField, useLocale } from '@heroui/react';
import { useState } from 'react';
import { cn } from './cn.ts';
import type { CommentEntry, CommentThread } from './comment-types.ts';
import type { EditorMessages } from './editor-messages.tsx';
import { isComposingKey } from './ime.ts';
import { formatMessage } from './message-format.ts';
import { Input } from './text-input.tsx';

type Labels = EditorMessages['comments'];
type Confirm = { kind: 'comment'; id: string } | { kind: 'thread' } | null;

function formatTime(timestamp: string, locale: string) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function CommentEntryRow({
  entry,
  canDelete,
  labels,
  onDelete,
}: {
  entry: CommentEntry;
  canDelete: boolean;
  labels: Labels;
  onDelete: () => void;
}) {
  const { locale } = useLocale();
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <span className="font-medium text-foreground">{entry.author}</span>
        <time dateTime={entry.timestamp}>
          {formatTime(entry.timestamp, locale)}
        </time>
      </div>
      {entry.deleted ? (
        <p className="text-xs italic text-muted">{labels.deleted}</p>
      ) : (
        <p dir="auto" className="whitespace-pre-wrap wrap-anywhere text-sm">
          {entry.content}
        </p>
      )}
      {canDelete && !entry.deleted ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-label={formatMessage(labels.deleteCommentAria, {
            author: entry.author,
          })}
          onPress={onDelete}
          className="h-auto min-w-0 w-fit rounded-md px-0 py-0 text-xs font-normal text-muted hover:bg-transparent hover:text-danger-soft-foreground hover:underline hover:underline-offset-2 data-[hovered=true]:bg-transparent"
        >
          {labels.delete}
        </Button>
      ) : null}
    </div>
  );
}

function DeleteConfirm({
  labels,
  thread,
  onCancel,
  onConfirm,
}: {
  labels: Labels;
  thread: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { direction } = useLocale();
  const onOpenChange = (open: boolean) => {
    if (!open) onCancel();
  };
  return (
    <AlertDialog.Backdrop
      isDismissable
      isKeyboardDismissDisabled={false}
      isOpen
      onOpenChange={onOpenChange}
    >
      <AlertDialog.Container>
        <AlertDialog.Dialog dir={direction}>
          <AlertDialog.Header>
            <AlertDialog.Icon status="danger" />
            <AlertDialog.Heading>
              {thread ? labels.confirmDeleteThread : labels.confirmDelete}
            </AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Footer>
            <Button variant="tertiary" onPress={onCancel}>
              {labels.cancel}
            </Button>
            <Button variant="danger-soft" onPress={onConfirm}>
              {labels.delete}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}

function ReplyForm({
  labels,
  onReply,
}: {
  labels: Labels;
  onReply: (content: string) => void;
}) {
  const [value, setValue] = useState('');
  const canSubmit = value.trim().length > 0;
  const submit = () => {
    if (!canSubmit) return;
    onReply(value);
    setValue('');
  };
  return (
    <div className="flex items-end gap-1.5">
      <TextField
        aria-label={labels.replyPlaceholder}
        value={value}
        onChange={setValue}
        className="min-w-0 flex-1"
      >
        <Input
          dir={value ? 'auto' : undefined}
          placeholder={labels.replyPlaceholder}
          className="w-full"
          onKeyDown={(event) => {
            if (isComposingKey(event)) return;
            if (event.key === 'Enter') {
              event.preventDefault();
              submit();
            }
          }}
        />
      </TextField>
      <Button
        size="sm"
        variant="ghost"
        className="h-8 shrink-0 rounded-md px-2 text-xs font-medium text-foreground"
        isDisabled={!canSubmit}
        onPress={submit}
      >
        {labels.reply}
      </Button>
    </div>
  );
}

export function CommentThreadCard({
  thread,
  active,
  labels,
  onJump,
  onReply,
  onDeleteComment,
  onDeleteThread,
}: {
  thread: CommentThread;
  active: boolean;
  labels: Labels;
  onJump: () => void;
  onReply: (content: string) => void;
  onDeleteComment: (commentId: string) => void;
  onDeleteThread: () => void;
}) {
  const [confirm, setConfirm] = useState<Confirm>(null);
  const visible = thread.comments.filter((entry) => !entry.deleted).length;
  const confirmDelete = () => {
    if (confirm?.kind === 'thread') onDeleteThread();
    else if (confirm?.kind === 'comment') onDeleteComment(confirm.id);
    setConfirm(null);
  };
  return (
    <article
      data-comment-thread-id={thread.id}
      data-active={active || undefined}
      className={cn(
        'flex flex-col gap-2 border-t border-separator py-3 first:border-t-0 first:pt-0 last:pb-0',
        active && 'rounded-md bg-accent/5'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onPress={onJump}
          aria-label={formatMessage(labels.goToComment, {
            quote: thread.quote,
          })}
          className="h-auto min-w-0 flex-1 justify-start whitespace-normal rounded-md border-s border-separator px-0 ps-2 py-0 text-start text-xs font-normal italic text-muted hover:bg-transparent hover:text-foreground data-[hovered=true]:bg-transparent"
        >
          {thread.quote}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onPress={() => setConfirm({ kind: 'thread' })}
          aria-label={labels.deleteThread}
          className="h-auto min-w-0 shrink-0 rounded-md px-0 py-0 text-xs font-normal text-muted hover:bg-transparent hover:text-danger-soft-foreground hover:underline hover:underline-offset-2 data-[hovered=true]:bg-transparent"
        >
          {labels.deleteThread}
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        {thread.comments.map((entry) => (
          <CommentEntryRow
            key={entry.id}
            entry={entry}
            labels={labels}
            canDelete={visible > 0}
            onDelete={() => setConfirm({ kind: 'comment', id: entry.id })}
          />
        ))}
      </div>
      {confirm ? (
        <DeleteConfirm
          thread={confirm.kind === 'thread' || visible <= 1}
          labels={labels}
          onCancel={() => setConfirm(null)}
          onConfirm={confirmDelete}
        />
      ) : null}
      <ReplyForm labels={labels} onReply={onReply} />
    </article>
  );
}
