import { Button, Dropdown, Label } from '@heroui/react';
import {
  $getSelection,
  $isRangeSelection,
  $onUpdate,
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { Plus } from 'lucide-react';
import { useContext, useMemo, useRef, useState } from 'react';
import {
  $createFeedbackNode,
  $createRubyNode,
  FeedbackNode,
  RubyNode,
} from './annotation-nodes.tsx';
import type { Entry } from './annotations.ts';
import { isBlockAllowed } from './block-access.ts';
import {
  $insertDocumentBlock,
  $restoreBlockSelection,
} from './block-insert.ts';
import { useCommandItems } from './defined-commands.tsx';
import { definedSpecs } from './defined-specs.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { $createEmbedNode } from './embed-node.tsx';
import { $createEquationNode } from './equation-node.tsx';
import {
  acceptsFiles,
  FilePickerContext,
  fileItems,
  pickFiles,
} from './file-commands.ts';
import { type InsertAction, insertActions } from './insert-actions.ts';
import { InsertDialog } from './insert-dialog.tsx';
import { InsertOptions } from './insert-options.ts';
import { captureSelection } from './link-url.ts';
import { blockItem, type SlashItem } from './slash-menu-items.ts';

interface Session {
  action: InsertAction;
  selection: BaseSelection | null;
}

export function insertValue(
  editor: LexicalEditor,
  session: Session,
  value: string | Entry,
  inline = false
) {
  if (!editor.isEditable() || !value) return;
  editor.update(
    () => {
      $restoreBlockSelection(session.selection);
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      if (typeof value !== 'string') {
        if (value.kind === 'ruby')
          selection.insertNodes([$createRubyNode(value.text, value.reading)]);
        else $insertDocumentBlock($createFeedbackNode(value));
      } else if (session.action === 'embed')
        $insertDocumentBlock($createEmbedNode(value));
      else if (session.action === 'equation') {
        const equation = $createEquationNode(value, inline);
        if (inline) selection.insertNodes([equation]);
        else $insertDocumentBlock(equation);
      } else selection.insertText(value);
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
              run: (_editor, _openImage, selection) =>
                pickFiles(editor, id, selection),
            }) satisfies SlashItem
        ),
    [editor, slash, uploads]
  );
}

/** Share actions, saved-caret handling and forms between the toolbar and slash menu. */
export function useInsertMenu(editor: LexicalEditor) {
  const { writing } = useEditorMessages();
  const { emoji, embeds, equations, dictation } = useContext(InsertOptions);
  const ruby = editor.hasNode(RubyNode);
  const feedback = editor.hasNode(FeedbackNode);
  const [session, setSession] = useState<Session | null>(null);
  const own = useDefinedItems(editor);
  const commands = useCommandItems(editor);
  const actions = useMemo(
    () =>
      insertActions
        .filter(
          ({ id }) =>
            isBlockAllowed(editor, id) &&
            {
              date: true,
              dictation,
              emoji,
              equation: equations,
              embed: embeds,
              ruby,
              poll: feedback,
              review: feedback,
            }[id]
        )
        .map(
          ({ id, icon }) =>
            ({
              id,
              icon,
              label: writing[id],
              hint: id === 'emoji' ? ':' : '',
              run: (_editor, _openImage, selection) =>
                $onUpdate(() => setSession({ action: id, selection })),
            }) satisfies SlashItem
        ),
    [editor, emoji, embeds, equations, writing, ruby, feedback, dictation]
  );
  const files = useFileItems(editor);
  const items = useMemo<SlashItem[]>(
    () => [...own, ...commands, ...files, ...actions],
    [own, commands, files, actions]
  );
  // Read once: the document can change while the dialog is open, and the saved
  // selection then points at text that is gone.
  const selectedText = useMemo(
    () =>
      session?.action === 'ruby'
        ? editor.read(() => session.selection?.getTextContent())
        : undefined,
    [editor, session]
  );
  const close = () => setSession(null);
  const dialog = session && (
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
  return { items, dialog };
}

/** Slash items expect a caret in an update, which a toolbar button has lost. */
function runInsert(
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

export function InsertMenu({ editor }: { editor: LexicalEditor }) {
  const { writing } = useEditorMessages();
  const { items, dialog } = useInsertMenu(editor);
  const saved = useRef<BaseSelection | null>(null);
  if (items.length === 0) return null;
  return (
    <>
      <Dropdown
        onOpenChange={(isOpen) => {
          if (isOpen) saved.current = captureSelection(editor);
        }}
      >
        <Button
          size="sm"
          variant="ghost"
          className="h-8 gap-1 rounded-md px-1.5 text-sm"
        >
          <Plus className="size-4" />
          {writing.insert}
        </Button>
        <Dropdown.Popover data-editor-overlay="">
          <Dropdown.Menu
            aria-label={writing.insert}
            onAction={(key) => {
              const item = items.find(({ id }) => id === key);
              if (item) runInsert(editor, item, saved.current);
            }}
          >
            {items.map(({ id, icon: Icon, label }) => (
              <Dropdown.Item
                key={id}
                id={id}
                textValue={label}
                className="rounded-md"
              >
                <Icon className="size-4 text-muted" />
                <Label>{label}</Label>
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
      {dialog}
    </>
  );
}
