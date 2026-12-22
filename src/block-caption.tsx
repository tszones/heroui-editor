import { Input } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import {
  $getNodeByKey,
  $isElementNode,
  type LexicalEditor,
  type NodeKey,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { blockSlots } from './block-slots.ts';
import { setBlockCaption } from './block-style-commands.ts';
import { useBlockStyle } from './block-style-context.tsx';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useBlockLook } from './use-block-look.ts';

/** Puts the caret in the text the title belongs to, or right after it. */
function returnToBlock(editor: LexicalEditor, key: NodeKey) {
  editor.getRootElement()?.focus({ preventScroll: true });
  // Leaving the field saves it without touching the caret. Finish that first.
  editor.read(() => {});
  editor.update(
    () => {
      const block = $getNodeByKey(key);
      if ($isElementNode(block)) block.selectStart();
      else block?.selectNext(0, 0);
    },
    { tag: SKIP_SCROLL_INTO_VIEW_TAG }
  );
}

/**
 * File name, table title or attribution, edited in place. Enter and Escape go
 * back to the text; Escape drops the change.
 */
export function BlockCaption({
  blockKey,
  label,
  className,
}: {
  blockKey: NodeKey;
  /** Name of the field, also shown while it is empty. */
  label: string;
  className?: string;
}) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const { caption } = useBlockLook(blockKey);
  // Images have a caption of their own, written under the picture.
  if (useBlockStyle(blockKey)?.block === 'image') return null;
  if (!editable)
    return caption ? (
      <span className={cn('min-w-0 truncate', className)}>{caption}</span>
    ) : null;
  return (
    <Input
      key={caption}
      aria-label={label}
      placeholder={label}
      defaultValue={caption}
      maxLength={500}
      spellCheck={false}
      onBlur={({ target }) => setBlockCaption(editor, blockKey, target.value)}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key !== 'Enter' && event.key !== 'Escape') return;
        event.preventDefault();
        // Focus moves to the text first, so the editor would act on this key too.
        event.stopPropagation();
        if (event.key === 'Escape') event.currentTarget.value = caption;
        returnToBlock(editor, blockKey);
      }}
      className={cn(
        'h-7 min-h-0 w-auto min-w-0 max-w-full rounded-md border-0 bg-transparent px-1.5 py-0 text-inherit shadow-none [field-sizing:content] placeholder:text-muted hover:bg-default focus:bg-field',
        className
      )}
    />
  );
}

/** Titles above tables. They sit in the table, outside the document text. */
export function TableCaptions() {
  const [editor] = useLexicalComposerContext();
  const store = blockSlots(editor, 'caption');
  const slots = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot
  );
  const { blockStyles } = useEditorMessages();
  return Array.from(slots, ([key, slot]) =>
    createPortal(
      <BlockCaption
        blockKey={key}
        label={blockStyles.tableTitle}
        className="sticky start-0 -ms-1.5"
      />,
      slot,
      key
    )
  );
}
