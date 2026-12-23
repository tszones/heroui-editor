import { $isLinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link';
import { mergeRegister } from '@lexical/utils';
import {
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  COLLABORATION_TAG,
  COMMAND_PRIORITY_BEFORE_CRITICAL,
  type EditorState,
  FORMAT_TEXT_COMMAND,
  HISTORIC_TAG,
  INDENT_CONTENT_COMMAND,
  type LexicalCommand,
  type LexicalEditor,
  type NodeKey,
  OUTDENT_CONTENT_COMMAND,
  PASTE_TAG,
  REDO_COMMAND,
  UNDO_COMMAND,
  type UpdateListenerPayload,
} from 'lexical';
import { announce, type Voice, voiceOf } from './announce.ts';
import { blockNames, placeOf } from './announce-blocks.ts';
import { movedMessage, selectionMessage } from './block-announce.ts';
import {
  BLOCKS_DELETED_TAG,
  BLOCKS_DUPLICATED_TAG,
  BLOCKS_MOVED_TAG,
} from './block-edit-tags.ts';
import type { InlineFormat } from './blocks.ts';
import { isInitializationUpdate } from './editor-history.ts';
import type { EditorMessages } from './editor-messages.tsx';
import { formatMessage } from './message-format.ts';

/** What was asked for. The update that follows tells what came of it. */
interface Pending {
  history?: 'undo' | 'redo';
  format?: InlineFormat;
  level?: boolean;
  /** False takes the link away. */
  link?: boolean;
}

function blockChange(
  { editorState, prevEditorState, ...update }: UpdateListenerPayload,
  [messages, locale]: Voice,
  editor: LexicalEditor
): string {
  const { announcements: labels } = messages;
  const { tags, dirtyElements, dirtyLeaves } = update;
  const dirty = [...dirtyElements.keys(), ...dirtyLeaves];
  const isIn = (state: EditorState) => (key: NodeKey) =>
    state._nodeMap.has(key);
  const [before, after] = [isIn(prevEditorState), isIn(editorState)];
  const added = blockNames(
    editorState,
    dirty.filter((key) => !before(key) && after(key)),
    messages,
    editor
  );
  const gone = blockNames(
    prevEditorState,
    dirty.filter((key) => before(key) && !after(key)),
    messages,
    editor
  );
  if (tags.has(BLOCKS_DUPLICATED_TAG)) return labels.duplicated;
  if (tags.has(BLOCKS_DELETED_TAG) && gone.all > 1)
    return formatMessage(labels.blocksDeleted, { count: gone.all }, locale);
  if (added.all === gone.all && !tags.has(PASTE_TAG)) {
    const from = placeOf(prevEditorState, messages, editor);
    const to = placeOf(editorState, messages, editor);
    const isSame = from?.key === to?.key || added.all > 0;
    if (from && to && isSame && from.name !== to.name)
      return formatMessage(labels.changed, { block: to.name });
  }
  if (added.named.length === 1)
    return formatMessage(labels.inserted, { block: added.named[0] });
  if (gone.named.length === 1 && added.all === 0)
    return formatMessage(labels.deleted, { block: gone.named[0] });
  if (tags.has(BLOCKS_DELETED_TAG))
    return formatMessage(labels.deleted, { block: messages.writing.anyBlock });
  return '';
}

function $hasFormat(format: InlineFormat): boolean {
  const selection = $getSelection();
  if ($isRangeSelection(selection)) return selection.hasFormat(format);
  const text = selection?.getNodes().find($isTextNode);
  return text?.hasFormat(format) ?? false;
}

function formatChange(
  editor: LexicalEditor,
  format: InlineFormat,
  { announcements: labels, formats }: EditorMessages
): string {
  const root = editor.getRootElement();
  // A pressed button says so itself.
  if (!root || root.ownerDocument.activeElement !== root) return '';
  const isOn = editor.getEditorState().read(() => $hasFormat(format));
  return formatMessage(isOn ? labels.formatOn : labels.formatOff, {
    format: formats[format],
  });
}

function levelChange(
  { editorState, prevEditorState }: UpdateListenerPayload,
  [messages, locale]: Voice,
  editor: LexicalEditor
): string {
  const from = placeOf(prevEditorState, messages, editor);
  const to = placeOf(editorState, messages, editor);
  if (!to?.level || from?.level === to.level) return '';
  return formatMessage(
    messages.announcements.level,
    { level: to.level },
    locale
  );
}

function linkChange(
  { dirtyElements, editorState, prevEditorState }: UpdateListenerPayload,
  isAdded: boolean,
  { announcements: labels, commands }: EditorMessages
): string {
  const { _nodeMap: nodes } = isAdded ? editorState : prevEditorState;
  if (![...dirtyElements.keys()].some((key) => $isLinkNode(nodes.get(key))))
    return '';
  return formatMessage(isAdded ? labels.inserted : labels.deleted, {
    block: commands.link,
  });
}

/** Says what a command did, for people who cannot see it happen. */
export function registerChangeAnnouncer(editor: LexicalEditor): () => void {
  let pending: Pending = {};
  let selected = '';
  /** Only listens. The command goes on to whoever handles it. */
  const on = <T>(command: LexicalCommand<T>, note: (payload: T) => void) =>
    editor.registerCommand(
      command,
      (payload) => {
        note(payload);
        return false;
      },
      COMMAND_PRIORITY_BEFORE_CRITICAL
    );
  const step = (history: 'undo' | 'redo') => () => {
    pending = { history };
    setTimeout(() => {
      if (pending.history !== history) return;
      pending = {};
      announce(editor, ({ announcements: { nothingToUndo, nothingToRedo } }) =>
        history === 'undo' ? nothingToUndo : nothingToRedo
      );
    });
  };
  const messageFor = (
    update: UpdateListenerPayload,
    asked: Pending,
    voice: Voice
  ) => {
    const { undone, redone } = voice[0].announcements;
    const { tags } = update;
    const next = selectionMessage(editor, ...voice);
    const isNewSelection = next !== selected;
    selected = next;
    if (tags.has(HISTORIC_TAG))
      return asked.history === 'redo' ? redone : asked.history && undone;
    if (tags.has(COLLABORATION_TAG)) return '';
    if (tags.has(BLOCKS_MOVED_TAG))
      return (
        levelChange(update, voice, editor) || movedMessage(editor, ...voice)
      );
    return (
      blockChange(update, voice, editor) ||
      (asked.format && formatChange(editor, asked.format, voice[0])) ||
      (asked.level && levelChange(update, voice, editor)) ||
      (asked.link !== undefined && linkChange(update, asked.link, voice[0])) ||
      (isNewSelection && next)
    );
  };
  return mergeRegister(
    on(UNDO_COMMAND, step('undo')),
    on(REDO_COMMAND, step('redo')),
    on(FORMAT_TEXT_COMMAND, (format) => {
      pending = { format: format as InlineFormat };
    }),
    on(TOGGLE_LINK_COMMAND, (link) => {
      pending = { link: link !== null };
    }),
    on(INDENT_CONTENT_COMMAND, () => {
      pending = { level: true };
    }),
    on(OUTDENT_CONTENT_COMMAND, () => {
      pending = { level: true };
    }),
    editor.registerUpdateListener((update) => {
      const asked = pending;
      pending = {};
      const voice = voiceOf(editor);
      if (!voice || isInitializationUpdate(update.tags)) return;
      const message = messageFor(update, asked, voice);
      if (message) announce(editor, message);
    })
  );
}
