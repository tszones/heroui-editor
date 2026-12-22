import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import type { NodeKey } from 'lexical';
import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { blockSlots } from './block-slots.ts';
import { useBlockStyle } from './block-style-context.tsx';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useBlockLook } from './use-block-look.ts';
import { CaptionField } from './writing-on-demand.tsx';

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
  const editable = useLexicalEditable();
  const { caption } = useBlockLook(blockKey);
  // Images have a caption of their own, written under the picture.
  if (useBlockStyle(blockKey)?.block === 'image') return null;
  if (!editable)
    return caption ? (
      <span className={cn('min-w-0 truncate', className)}>{caption}</span>
    ) : null;
  return (
    <CaptionField
      blockKey={blockKey}
      label={label}
      caption={caption}
      className={className}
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
