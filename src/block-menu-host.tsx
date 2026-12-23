import type { BaseSelection, LexicalEditor, NodeKey } from 'lexical';
import { type RefObject, useRef, useState } from 'react';
import { rememberPlace } from './block-focus.ts';
import { BlockMenu } from './block-menu.tsx';
import { MARK_BLOCKS_COMMAND } from './block-selection.ts';
import { $isBlockSelection } from './selected-blocks.ts';

interface MenuSession {
  keys: readonly NodeKey[];
  link?: NodeKey;
  /** Opens at a point on the screen instead of at the anchor. */
  point?: { left: number; top: number };
}

/** Opens the block menu, and returns to the text once something was done. */
export function useBlockMenuHost(
  editor: LexicalEditor,
  onImage: (selection: BaseSelection | null) => void,
  anchor?: RefObject<HTMLElement | null>
) {
  const [session, setSession] = useState<MenuSession | null>(null);
  const [isOpen, setOpen] = useState(false);
  const point = useRef<HTMLSpanElement>(null);
  const fromText = useRef(false);
  const goBack = useRef(() => {});

  const onClose = (action?: string) => {
    setOpen(false);
    editor.dispatchCommand(MARK_BLOCKS_COMMAND, null);
    // These open a dialog of their own, which takes the focus.
    if (action === 'insert:image' || action === 'numbering') return;
    const hasBlocks = $isBlockSelection(editor.getEditorState()._selection);
    if (!action && !fromText.current && !hasBlocks) return;
    // The editor puts its own caret back. The browser would go to the start.
    requestAnimationFrame(goBack.current);
  };

  const element = session && (
    <>
      {session.point ? (
        <span
          ref={point}
          aria-hidden
          className="pointer-events-none fixed size-px"
          style={session.point}
        />
      ) : null}
      <BlockMenu
        isOpen={isOpen}
        target={session}
        anchor={session.point || !anchor ? point : anchor}
        onImage={onImage}
        onClose={onClose}
      />
    </>
  );
  return {
    isOpen,
    open: (next: MenuSession) => {
      const root = editor.getRootElement();
      fromText.current = root?.ownerDocument.activeElement === root;
      goBack.current = rememberPlace(editor);
      editor.dispatchCommand(MARK_BLOCKS_COMMAND, next.keys);
      setSession(next);
      setOpen(true);
    },
    element,
  };
}
