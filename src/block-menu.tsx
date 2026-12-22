import type { BaseSelection } from 'lexical';
import type { RefObject } from 'react';

import { ActionMenu } from './action-menu.tsx';
import type { BlockActionTarget } from './block-run.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useBlockMenu } from './use-block-menu.ts';

export interface BlockMenuProps {
  target: Pick<BlockActionTarget, 'keys' | 'link'>;
  /** The handle, or a point under the pointer. */
  anchor: RefObject<HTMLElement | null>;
  isOpen: boolean;
  onImage: (selection: BaseSelection | null) => void;
  /** Called with the action that ran, or without one when dismissed. */
  onClose: (action?: string) => void;
}

/** Menu for whole blocks: beside its anchor, or from the bottom on a phone. */
export function BlockMenu({
  target,
  anchor,
  isOpen,
  onImage,
  onClose,
}: BlockMenuProps) {
  const { writing } = useEditorMessages();
  const { menu, run } = useBlockMenu(target, onImage);
  return (
    <ActionMenu
      menu={menu}
      label={writing.blockActions}
      anchor={anchor}
      isOpen={isOpen}
      onAction={(id) => {
        run(id);
        onClose(id);
      }}
      onClose={onClose}
    />
  );
}
