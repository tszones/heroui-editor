import { Button } from '@heroui/react';
import {
  CommandMenu,
  type CommandMenuItem,
  type CommandMenuState,
  TriggerMenuList,
  TriggerMenuPopover,
} from 'heroui-editor';
import {
  $isBlankDocument,
  type Attachment,
  type AttachmentOptions,
  type AttachmentProblem,
  type AttachmentStatus,
  type AttachmentsState,
  type AttachmentUploader,
  BlockEditor,
  type ComposerMessage,
  type ComposerOptions,
  type ComposerState,
  insertTrigger,
  links,
  lists,
  type SendShortcut,
  useAttachments,
  useComposer,
  useEditorValue,
} from 'heroui-editor/blocks';
import { useLexicalComposerContext } from 'heroui-editor/runtime';
import { save, show } from './your-app.ts';

// #region useComposer ComposerOptions
const blocks = [lists, links];

function Send(options: ComposerOptions) {
  const { canSend, isSending, send, stop } = useComposer(options);
  return isSending ? (
    <Button onPress={stop}>Stop</Button>
  ) : (
    <Button isDisabled={!canSend} onPress={send}>
      Send
    </Button>
  );
}

export const chat = (
  <BlockEditor aria-label="Message" blocks={blocks} toolbar={false}>
    <Send draft="chat-42" onSend={({ markdown }) => save(markdown)} />
  </BlockEditor>
);
// #endregion

// #region ComposerMessage
export async function send(message: ComposerMessage, signal: AbortSignal) {
  const body = JSON.stringify(message.document);
  const response = await fetch('/api/comments', {
    method: 'POST',
    body,
    signal,
  });
  if (!response.ok) throw new Error('Not sent');
}
// #endregion

// #region ComposerState
export function NotSent({ error, send }: ComposerState) {
  return error ? <Button onPress={send}>Try again</Button> : null;
}
// #endregion

// #region SendShortcut
export const forComments: SendShortcut = 'mod-enter';
// #endregion

// #region useAttachments AttachmentsState
/** Place it inside `BlockEditor`. */
export function SendWithFiles({ onSend }: Pick<ComposerOptions, 'onSend'>) {
  const attachments: AttachmentsState = useAttachments({ upload });
  return (
    <>
      <input
        type="file"
        multiple
        aria-label="Attach files"
        onChange={({ target }) => attachments.add(target.files ?? [])}
      />
      <Send attachments={attachments} onSend={onSend} />
    </>
  );
}
// #endregion

// #region AttachmentUploader
const upload: AttachmentUploader = async (file, signal) => {
  const response = await fetch('/api/files', {
    method: 'POST',
    body: file,
    signal,
  });
  if (!response.ok) throw new Error('Not stored');
  return response.text();
};
// #endregion

// #region AttachmentOptions
export const onlyPictures: AttachmentOptions = {
  upload,
  accept: 'image/*',
  maxSize: 5_000_000,
};
// #endregion

// #region Attachment
export const fileLine = ({ name, url }: Attachment) =>
  url ? <a href={url}>{name}</a> : <span>{name}</span>;
// #endregion

// #region AttachmentStatus
export const steps: Record<AttachmentStatus, string> = {
  uploading: 'Uploading…',
  done: 'Ready',
  failed: 'Not stored',
};
// #endregion

// #region AttachmentProblem
export const reasons: Record<AttachmentProblem, string> = {
  type: 'This kind of file cannot be sent.',
  size: 'The file is too large.',
  upload: 'The upload failed.',
};
// #endregion

// #region $isBlankDocument
export function SaveNote() {
  const isBlank = useEditorValue($isBlankDocument);
  return <Button isDisabled={isBlank}>Save</Button>;
}
// #endregion

// #region CommandMenu CommandMenuItem
const commands: CommandMenuItem[] = [
  { id: 'refund', name: 'refund', text: 'Your refund is on its way.' },
  { id: 'close', name: 'close', onSelect: () => show('closed') },
];

export const withCommands = (
  <BlockEditor blocks={blocks}>
    <CommandMenu commands={commands}>
      {(menu) => <Commands {...menu} />}
    </CommandMenu>
  </BlockEditor>
);
// #endregion

// #region CommandMenuState
export function Commands({ items }: CommandMenuState) {
  return (
    <TriggerMenuPopover className="bg-overlay p-1">
      {items.length > 0 ? <TriggerMenuList /> : 'No command'}
    </TriggerMenuPopover>
  );
}
// #endregion

// #region insertTrigger
export function MentionButton() {
  const [editor] = useLexicalComposerContext();
  return <Button onPress={() => insertTrigger(editor, '@')}>Mention</Button>;
}
// #endregion
