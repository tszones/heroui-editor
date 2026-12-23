'use client';

import { Button, ProgressCircle, Tooltip, useLocale } from '@heroui/react';
import {
  type Attachment,
  type AttachmentsState,
  type ComposerState,
  useEditorMessages,
} from 'heroui-editor/blocks';
import { ArrowUp, FileText, Plus, RotateCw, Square, X } from 'lucide-react';
import { type ReactNode, useRef } from 'react';

/** A round button with its name in a tooltip. Leaves the caret in the text. */
export function ComposerButton({
  label,
  children,
  isDisabled,
  isPressed,
  onPress,
  className = '',
  variant = 'ghost',
}: {
  label: string;
  children: ReactNode;
  isDisabled?: boolean;
  /** Makes it a switch. */
  isPressed?: boolean;
  onPress: () => void;
  className?: string;
  variant?: 'ghost' | 'primary' | 'tertiary';
}) {
  return (
    <Tooltip delay={600}>
      <Button
        isIconOnly
        preventFocusOnPress
        aria-label={label}
        aria-pressed={isPressed}
        isDisabled={isDisabled}
        size="sm"
        variant={isPressed ? 'tertiary' : variant}
        className={`size-9 min-w-9 shrink-0 pointer-coarse:size-11 pointer-coarse:min-w-11 ${className}`}
        onPress={onPress}
      >
        {children}
      </Button>
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip>
  );
}

/** Opens the file dialog. Pasting and dropping files works without it. */
export function AttachButton({
  attachments,
  accept,
}: {
  attachments: AttachmentsState;
  accept?: string;
}) {
  const { composer: labels } = useEditorMessages();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <ComposerButton
        label={labels.attach}
        className="text-muted"
        onPress={() => input.current?.click()}
      >
        <Plus aria-hidden="true" className="size-5!" />
      </ComposerButton>
      <input
        ref={input}
        hidden
        multiple
        type="file"
        accept={accept}
        onChange={(event) => {
          attachments.add(event.target.files ?? []);
          // Choosing the same file again has to count.
          event.target.value = '';
        }}
      />
    </>
  );
}

/** Sends, and becomes Stop while an answer is on its way. */
export function SendButton({ composer }: { composer: ComposerState }) {
  const { composer: labels } = useEditorMessages();
  const { canSend, isSending, send, stop } = composer;
  return (
    <ComposerButton
      label={isSending ? labels.stop : labels.send}
      isDisabled={!isSending && !canSend}
      variant="primary"
      onPress={isSending ? stop : send}
    >
      {isSending ? (
        <Square aria-hidden="true" className="size-3! fill-current" />
      ) : (
        <ArrowUp aria-hidden="true" className="size-5!" />
      )}
    </ComposerButton>
  );
}

const problems = {
  type: 'wrongType',
  size: 'tooLarge',
  upload: 'uploadFailed',
} as const;

function formatSize(bytes: number, locale: string) {
  const isLarge = bytes >= 1_000_000;
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: isLarge ? 'megabyte' : 'kilobyte',
    maximumFractionDigits: isLarge ? 1 : 0,
  }).format(Math.max(1, bytes / (isLarge ? 1_000_000 : 1000)));
}

function AttachedFile({
  item: { id, name, preview, problem, progress, size, status },
  attachments,
}: {
  item: Attachment;
  attachments: AttachmentsState;
}) {
  const { composer: labels } = useEditorMessages();
  const { locale } = useLocale();
  const isPicture = preview !== undefined && !problem;
  const wait =
    status === 'uploading' ? (
      <ProgressCircle
        aria-label={name}
        size="sm"
        isIndeterminate={progress === undefined}
        value={(progress ?? 0) * 100}
      >
        <ProgressCircle.Track>
          <ProgressCircle.TrackCircle />
          <ProgressCircle.FillCircle />
        </ProgressCircle.Track>
      </ProgressCircle>
    ) : null;
  return (
    <li
      className={`relative flex h-16 shrink-0 overflow-hidden rounded-xl border border-separator bg-surface-secondary ${isPicture ? 'w-16' : 'w-56 items-center gap-2.5 ps-3 pe-9'}`}
    >
      {preview ? (
        <img
          alt={isPicture ? name : ''}
          src={preview}
          className={`object-cover ${isPicture ? 'size-full' : 'size-9 shrink-0 rounded-md'} ${wait ? 'opacity-40' : ''}`}
        />
      ) : (
        (wait ?? (
          <FileText aria-hidden="true" className="size-5 shrink-0 text-muted" />
        ))
      )}
      {isPicture && wait ? (
        <span className="absolute inset-0 grid place-items-center">{wait}</span>
      ) : null}
      {isPicture ? null : (
        <span className="min-w-0 flex-1 text-sm leading-5">
          <span className="block truncate font-medium">{name}</span>
          <span
            className={`block truncate text-xs ${problem ? 'text-danger-soft-foreground' : 'text-muted'}`}
          >
            {problem ? labels[problems[problem]] : formatSize(size, locale)}
          </span>
        </span>
      )}
      {problem === 'upload' ? (
        <Button
          isIconOnly
          preventFocusOnPress
          size="sm"
          variant="ghost"
          aria-label={labels.retryFile.replace('{name}', name)}
          className="size-8 min-w-8 shrink-0"
          onPress={() => attachments.retry(id)}
        >
          <RotateCw aria-hidden="true" className="size-4" />
        </Button>
      ) : null}
      <Button
        isIconOnly
        preventFocusOnPress
        size="sm"
        variant="ghost"
        aria-label={labels.removeFile.replace('{name}', name)}
        className="absolute end-1 top-1 size-6 min-w-6 bg-overlay text-overlay-foreground shadow-surface after:absolute after:-inset-2.5"
        onPress={() => attachments.remove(id)}
      >
        <X aria-hidden="true" className="size-3.5!" />
      </Button>
    </li>
  );
}

/** The files that go with the next message. Nothing while there are none. */
export function AttachmentList({
  attachments,
  className = '',
}: {
  attachments: AttachmentsState;
  className?: string;
}) {
  const { composer: labels } = useEditorMessages();
  if (attachments.items.length === 0) return null;
  return (
    <ul
      aria-label={labels.attachments}
      className={`flex max-h-37 flex-wrap gap-2 overflow-y-auto [scrollbar-width:thin] ${className}`}
    >
      {attachments.items.map((item) => (
        <AttachedFile key={item.id} item={item} attachments={attachments} />
      ))}
    </ul>
  );
}

/** Says that the message did not leave. The text is back in the editor. */
export function SendError({ composer }: { composer: ComposerState }) {
  const { composer: labels } = useEditorMessages();
  if (composer.error === null) return null;
  return (
    <p role="alert" className="px-4 pt-2 text-sm text-danger-soft-foreground">
      {labels.sendFailed}
    </p>
  );
}
