import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { LexicalEditor, NodeKey } from 'lexical';
import { type ComponentType, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { BlockCaption } from './block-caption.tsx';
import { blockSlots, type SlotName } from './block-slots.ts';
import { useBlockStyle } from './block-style-context.tsx';
import type { BlockStylePartProps } from './block-style-model.ts';
import { DefinedBlocks } from './defined-blocks.tsx';
import { useEditorMessages } from './editor-messages.tsx';

function Caption({ blockKey }: BlockStylePartProps) {
  const { blockStyles } = useEditorMessages();
  return (
    <BlockCaption
      blockKey={blockKey}
      label={blockStyles.source}
      className="-ms-1.5 text-sm text-muted"
    />
  );
}

function Head(props: BlockStylePartProps) {
  const style = useBlockStyle(props.blockKey);
  // Code draws its own parts, with its language.
  if (!style || style.block === 'code') return null;
  const Header = 'Header' in style ? style.Header : null;
  return Header ? <Header {...props} /> : null;
}

function Foot(props: BlockStylePartProps) {
  const style = useBlockStyle(props.blockKey);
  if (!style || style.block === 'code') return <Caption {...props} />;
  const Footer = ('Footer' in style && style.Footer) || Caption;
  return <Footer {...props} />;
}

function Parts({
  editor,
  name,
  Part,
}: {
  editor: LexicalEditor;
  name: SlotName;
  Part: ComponentType<BlockStylePartProps>;
}) {
  const store = blockSlots(editor, name);
  const slots = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot
  );
  return Array.from(slots, ([key, slot]: [NodeKey, HTMLElement]) =>
    createPortal(<Part editor={editor} blockKey={key} />, slot, key)
  );
}

/** Views of `extensions`, and what styles draw before and after the text of their blocks. */
export function BlockParts() {
  const [editor] = useLexicalComposerContext();
  return (
    <>
      <Parts editor={editor} name="head" Part={Head} />
      <Parts editor={editor} name="foot" Part={Foot} />
      <DefinedBlocks />
    </>
  );
}
