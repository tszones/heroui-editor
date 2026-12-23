import {
  $createParagraphNode,
  $getRoot,
  $setSelection,
  CLEAR_HISTORY_COMMAND,
  COMMAND_PRIORITY_LOW,
  type EditorState,
  KEY_ESCAPE_COMMAND,
  type LexicalEditor,
  type SerializedEditorState,
} from 'lexical';
import type { Attachment, AttachmentStore } from './attachments.ts';
import { registerDraft } from './draft.ts';
import { applyInitialState } from './editor-history.ts';
import { $isBlankDocument } from './empty-document.ts';
import { registerFileIntake } from './file-intake.ts';
import { registerKeepInView } from './keep-in-view.ts';
import { writeMarkdown } from './markdown-access.ts';
import { $readMentions } from './mention.ts';
import { isTouchScreen } from './platform.ts';
import { registerSendKey, type SendShortcut } from './send-key.ts';
import { $trimDocument } from './trim-document.ts';
import { hasUnstoredFiles } from './unstored-files.ts';
import type { AttachmentsState } from './use-attachments.ts';

export interface ComposerMessage {
  /** The saved document, for `DocumentReader` and for editing it later. */
  document: SerializedEditorState;
  /** The same text as Markdown, for example for a language model. */
  markdown: string;
  text: string;
  /** Identifiers of the people the text mentions. */
  mentions: readonly string[];
  attachments: readonly Attachment[];
}

export interface ComposerOptions {
  /**
   * Stores or sends the message. Return a promise to hold the next message back
   * until this one is done; `signal` aborts when somebody presses Stop.
   * Rejecting means it was not sent: the text comes back.
   */
  onSend: (message: ComposerMessage, signal: AbortSignal) => unknown;
  /** `mod-enter` is Ctrl+Enter, or ⌘+Enter on a Mac. @default 'enter' */
  sendOn?: SendShortcut;
  /**
   * `send` empties the editor at once, for chat. `success` keeps the text
   * locked in place until `onSend` is done, for forms and comments.
   * @default 'send'
   */
  clearOn?: 'send' | 'success';
  /** Keeps unsent text in this browser under this name. */
  draft?: string;
  /** What `useAttachments` returns. */
  attachments?: AttachmentsState;
  /** Nothing can be sent for now. @default false */
  isDisabled?: boolean;
}

function clearDocument(editor: LexicalEditor, focus: boolean) {
  editor.update(
    () => {
      const line = $createParagraphNode();
      $getRoot().clear().append(line);
      if (focus) line.select();
      else $setSelection(null);
    },
    { discrete: true }
  );
  // Undo must not bring back what has been sent.
  editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined);
}

async function readMessage(
  editor: LexicalEditor,
  state: EditorState,
  attachments: readonly Attachment[]
): Promise<ComposerMessage> {
  const { text, mentions } = state.read(() => ({
    text: $getRoot().getTextContent().trim(),
    mentions: $readMentions(),
  }));
  const markdown = (await writeMarkdown(editor, state))?.trim() ?? text;
  return { document: state.toJSON(), markdown, text, mentions, attachments };
}

interface ComposerStatus {
  isSending: boolean;
  /** What `onSend` rejected with, until the next try. */
  error: unknown;
}

const idle: ComposerStatus = { isSending: false, error: null };

/** One editor's sending state. While something listens, its keys work. */
export class ComposerStore {
  private status = idle;
  private request: AbortController | null = null;
  private listeners = new Set<() => void>();
  private openDraft: string | undefined;

  constructor(
    private editor: LexicalEditor,
    private options: { readonly current: ComposerOptions }
  ) {
    this.openDraft = options.current.draft;
  }

  getSnapshot = () => this.status;

  stop = () => this.request?.abort();

  send = () => void this.submit();

  /** Listens for the send key and for files, and keeps the draft. */
  connect(
    listener: () => void,
    draft: string | undefined,
    files: AttachmentStore | undefined
  ) {
    const { editor, options, listeners } = this;
    listeners.add(listener);
    const isOther = this.openDraft !== draft;
    this.openDraft = draft;
    const cleanups = [
      registerSendKey(
        editor,
        () => options.current.sendOn ?? 'enter',
        this.send
      ),
      draft === undefined ? undefined : registerDraft(editor, draft, isOther),
      files && registerFileIntake(editor, files.add),
      registerKeepInView(editor),
      editor.registerCommand(
        KEY_ESCAPE_COMMAND,
        () => {
          this.stop();
          return this.request !== null;
        },
        COMMAND_PRIORITY_LOW
      ),
    ];
    return () => {
      listeners.delete(listener);
      for (const cleanup of cleanups) cleanup?.();
    };
  }

  private setStatus(status: ComposerStatus) {
    this.status = status;
    for (const listener of this.listeners) listener();
  }

  private async submit() {
    const { editor } = this;
    const { attachments, clearOn = 'send', isDisabled } = this.options.current;
    const files = attachments?.store;
    const items = files?.getSnapshot() ?? [];
    if (isDisabled || this.request) return;
    if (items.some((item) => item.status !== 'done')) return;
    if (hasUnstoredFiles(editor)) return;
    if (editor.read($isBlankDocument) && items.length === 0) return;

    const frame = editor.getRootElement()?.closest('[data-editor-frame]');
    const isInUse = frame?.contains(document.activeElement) ?? false;
    editor.update($trimDocument, { discrete: true });
    const state = editor.getEditorState();
    const clearFirst = clearOn === 'send';
    if (clearFirst) {
      files?.take();
      clearDocument(editor, true);
    } else editor.setEditable(false);

    const error = await this.deliver(state, items);
    if (!clearFirst) {
      editor.setEditable(true);
      // On a phone, focus would keep the keyboard over what was just sent.
      const goesOn = error !== null || (isInUse && !isTouchScreen());
      if (error === null) {
        files?.take();
        clearDocument(editor, goesOn);
      }
      if (goesOn) editor.focus();
      else editor.blur();
    } else if (error !== null) {
      files?.giveBack(items);
      // Whatever has been typed since is newer than what failed.
      if (editor.read($isBlankDocument))
        applyInitialState(editor, state.toJSON());
    }
  }

  /** Calls `onSend` and returns why it failed, or null. */
  private async deliver(state: EditorState, items: readonly Attachment[]) {
    const { onSend } = this.options.current;
    const request = new AbortController();
    this.request = request;
    this.setStatus({ isSending: true, error: null });
    let error: unknown = null;
    try {
      const message = await readMessage(this.editor, state, items);
      await onSend(message, request.signal);
    } catch (reason) {
      // Somebody pressed Stop; that is not a failure.
      if (!request.signal.aborted) error = reason ?? new Error('Not sent');
    }
    this.request = null;
    this.setStatus({ isSending: false, error });
    return error;
  }
}
