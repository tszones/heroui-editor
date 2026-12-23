import { Button, Label, Popover, TextArea, TextField } from '@heroui/react';
import { $getNodeByKey, type LexicalEditor, type NodeKey } from 'lexical';
import { Trash2 } from 'lucide-react';
import { type RefObject, useRef, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { removeFootnote, updateFootnoteNote } from './footnote-edit.ts';
import { $isFootnoteNode } from './footnote-node.tsx';
import { isComposingKey } from './ime.ts';

function useNoteDraft(editor: LexicalEditor, nodeKey: NodeKey) {
  const initial = useRef(
    editor.getEditorState().read(() => {
      const node = $getNodeByKey(nodeKey);
      return $isFootnoteNode(node) ? node.getNote() : '';
    })
  ).current;
  const [value, setValue] = useState(initial);
  const commit = () => {
    const next = value.trim();
    if (next !== initial) updateFootnoteNote(editor, nodeKey, next);
  };
  return { value, setValue, commit };
}

function NoteField({
  value,
  onChange,
  onDone,
  onBlur,
}: {
  value: string;
  onChange: (value: string) => void;
  onDone: () => void;
  onBlur: () => void;
}) {
  const { footnote } = useEditorMessages();
  return (
    <TextField
      aria-label={footnote.text}
      value={value}
      onChange={onChange}
      fullWidth
    >
      <Label>{footnote.text}</Label>
      <TextArea
        autoFocus
        rows={3}
        className="resize-none"
        onBlur={onBlur}
        onKeyDown={(event) => {
          if (isComposingKey(event)) return;
          const closes =
            event.key === 'Escape' ||
            (event.key === 'Enter' && !event.shiftKey);
          if (!closes) return;
          event.preventDefault();
          event.stopPropagation();
          onDone();
        }}
      />
    </TextField>
  );
}

function RemoveButton({
  editor,
  nodeKey,
  close,
}: {
  editor: LexicalEditor;
  nodeKey: NodeKey;
  close: () => void;
}) {
  const { footnote } = useEditorMessages();
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      className="gap-1.5 text-danger-soft-foreground"
      onPress={() => {
        removeFootnote(editor, nodeKey);
        close();
        editor.focus();
      }}
    >
      <Trash2 aria-hidden="true" className="size-4" />
      {footnote.remove}
    </Button>
  );
}

export function FootnotePanel({
  editor,
  nodeKey,
  anchor,
  close,
}: {
  editor: LexicalEditor;
  nodeKey: NodeKey;
  anchor: RefObject<HTMLElement | null>;
  close: () => void;
}) {
  const { footnote } = useEditorMessages();
  const draft = useNoteDraft(editor, nodeKey);
  const done = () => {
    draft.commit();
    close();
    editor.focus();
  };
  return (
    <Popover.Content
      data-editor-overlay=""
      triggerRef={anchor}
      isOpen
      placement="bottom start"
      className="popover max-w-[calc(100vw-1.5rem)]"
      onOpenChange={(open) => {
        if (!open) done();
      }}
    >
      <Popover.Dialog
        aria-label={footnote.label}
        className="popover__dialog flex w-72 max-w-[calc(100vw-1.5rem)] flex-col gap-3"
      >
        <NoteField
          value={draft.value}
          onChange={draft.setValue}
          onDone={done}
          onBlur={() => {
            if (!editor.getRootElement()?.contains(document.activeElement))
              draft.commit();
          }}
        />
        <div className="flex justify-end">
          <RemoveButton editor={editor} nodeKey={nodeKey} close={close} />
        </div>
      </Popover.Dialog>
    </Popover.Content>
  );
}
