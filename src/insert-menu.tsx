import {
  $getSelection,
  $onUpdate,
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { useContext, useMemo, useState } from 'react';
import { $createFeedbackNode, $createRubyNode } from './annotation-nodes.tsx';
import type { Entry } from './annotations.ts';
import {
  $insertDocumentBlock,
  $restoreBlockSelection,
  $savedText,
} from './block-insert.ts';
import { useCommandItems } from './defined-menu-items.ts';
import { definedSpecs } from './defined-specs.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { $createEmbedNode } from './embed-node.tsx';
import { $ensureCaret } from './ensure-caret.ts';
import { $createEquationNode } from './equation-node.tsx';
import {
  acceptsFiles,
  FilePickerContext,
  fileItems,
  pickFiles,
} from './file-commands.ts';
import { $createFootnoteNode } from './footnote-node.tsx';
import { type InsertAction, isBlockAction } from './insert-actions.ts';
import { InsertDialog } from './insert-dialog.tsx';
import { blockItem, type SlashItem } from './slash-menu-items.ts';
import { $makeRoom } from './slash-place.ts';
import { useInsertActions } from './use-insert-actions.ts';

export interface InsertSession {
  action: InsertAction;
  selection: BaseSelection | null;
}

export function insertValue(
  editor: LexicalEditor,
  session: InsertSession,
  value: string | Entry,
  inline = false
) {
  if (!editor.isEditable() || !value) return;
  editor.update(
    () => {
      $restoreBlockSelection(session.selection);
      const selection = $ensureCaret();
      if (typeof value !== 'string') {
        if (value.kind === 'ruby')
          selection.insertNodes([$createRubyNode(value.text, value.reading)]);
        else $insertDocumentBlock($createFeedbackNode(value));
      } else if (session.action === 'footnote')
        selection.insertNodes([$createFootnoteNode(value)]);
      else if (session.action === 'embed')
        $insertDocumentBlock($createEmbedNode(value));
      else if (session.action === 'equation') {
        const equation = $createEquationNode(value, inline);
        if (inline) selection.insertNodes([equation]);
        else {
          $makeRoom({ id: 'equation', place: 'block' }, selection);
          $insertDocumentBlock(equation);
        }
      } else selection.insertRawText(value);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}

/** Blocks from `extensions`. They need no dialog: their view asks for the rest. */
function useDefinedItems(editor: LexicalEditor): SlashItem[] {
  const { blocks } = useEditorMessages();
  return useMemo(
    () =>
      definedSpecs(editor)
        .filter(({ offMenu }) => !offMenu)
        .map((spec) => ({
          ...blockItem(spec),
          label: blocks[spec.id] ?? spec.label,
          aliases: spec.terms,
          group: spec.group,
        })),
    [blocks, editor]
  );
}

/** Video and file, when the host stores files. */
function useFileItems(editor: LexicalEditor): SlashItem[] {
  const { slash } = useEditorMessages();
  const uploads = useContext(FilePickerContext);
  return useMemo(
    () =>
      fileItems
        .filter(({ id }) => uploads && acceptsFiles(editor, id))
        .map(
          ({ id, icon }) =>
            ({
              id,
              icon,
              label: slash[id],
              hint: '',
              place: 'later',
              run: (_editor, _openImage, selection) =>
                pickFiles(editor, id, selection),
            }) satisfies SlashItem
        ),
    [editor, slash, uploads]
  );
}

/** Everything this editor can insert, for the toolbar and the slash menu. */
export function useInsertItems(
  editor: LexicalEditor,
  open: (session: InsertSession) => void
): SlashItem[] {
  const { writing, footnote } = useEditorMessages();
  const own = useDefinedItems(editor);
  const commands = useCommandItems(editor);
  const files = useFileItems(editor);
  const actions = useInsertActions(editor);
  return useMemo(
    () => [
      ...own,
      ...commands,
      ...files,
      ...actions
        // A date from `extensions` takes the place of the one that is text.
        .filter(({ id }) => !commands.some((command) => command.id === id))
        .map(
          ({ id, icon }) =>
            ({
              id,
              icon,
              isInline: id === 'footnote',
              label: id === 'footnote' ? footnote.label : writing[id],
              hint: id === 'emoji' ? ':' : '',
              ...(isBlockAction(id) ? { place: 'later' } : { isInline: true }),
              run: (_editor, _openImage, selection) =>
                $onUpdate(() => open({ action: id, selection })),
            }) satisfies SlashItem
        ),
    ],
    [own, commands, files, actions, writing, footnote, open]
  );
}

/** The form of one action. It writes where the caret was. */
export function InsertForm({
  editor,
  session,
  close,
}: {
  editor: LexicalEditor;
  session: InsertSession;
  close: () => void;
}) {
  // Read once: the document can change while the dialog is open, and the saved
  // selection then points at text that is gone.
  const selectedText = useMemo(
    () =>
      session.action === 'ruby'
        ? editor.read(() => $savedText(session.selection))
        : undefined,
    [editor, session]
  );
  return (
    <InsertDialog
      action={session.action}
      selectedText={selectedText}
      close={close}
      insert={(value, inline) => {
        insertValue(editor, session, value, inline);
        close();
      }}
    />
  );
}

export function useInsertMenu(editor: LexicalEditor) {
  const [session, setSession] = useState<InsertSession | null>(null);
  const items = useInsertItems(editor, setSession);
  const dialog = session && (
    <InsertForm
      editor={editor}
      session={session}
      close={() => setSession(null)}
    />
  );
  return { items, dialog };
}

/** Slash items expect a caret in an update, which a toolbar button has lost. */
export function runInsert(
  editor: LexicalEditor,
  item: SlashItem,
  saved: BaseSelection | null
) {
  editor.update(
    () => {
      $restoreBlockSelection(saved);
      item.run(editor, () => {}, $getSelection()?.clone() ?? null);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
