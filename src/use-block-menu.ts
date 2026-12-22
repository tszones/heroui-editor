import type { BaseSelection } from 'lexical';
import { useContext, useMemo } from 'react';
import { readBlockFacts } from './block-facts.ts';
import { type BlockMenuEntry, blockMenu } from './block-menu-model.ts';
import { supportsBlock } from './block-registry.ts';
import { type BlockActionTarget, runBlockAction } from './block-run.ts';
import { readBlockSelection } from './block-selection.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { BuiltInImageContext } from './image-insert.tsx';
import { useApplePlatform } from './platform.ts';
import { useEditorComposer } from './use-editor-selector.ts';

export interface BlockMenuState {
  /** Groups of actions. Search them with `searchBlockMenu`. */
  menu: BlockMenuEntry[][];
  run: (id: string) => void;
}

/** The actions for some blocks, for a menu with a look of its own. */
export function useBlockMenu(
  { keys, link }: Pick<BlockActionTarget, 'keys' | 'link'>,
  onImage: (selection: BaseSelection | null) => void
): BlockMenuState {
  const editor = useEditorComposer();
  const messages = useEditorMessages();
  const image = useContext(BuiltInImageContext);
  const apple = useApplePlatform();
  const menu = useMemo(
    () =>
      blockMenu({
        messages,
        facts: readBlockFacts(editor, keys),
        apple,
        supports: (id) => supportsBlock(editor, id),
        image,
        link: link !== undefined,
        selected: readBlockSelection(editor).length > 0,
      }),
    [apple, editor, image, keys, link, messages]
  );
  return {
    menu,
    run: (id) => runBlockAction(editor, { keys, link, onImage }, id),
  };
}
