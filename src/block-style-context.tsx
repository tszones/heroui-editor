import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getNodeByKey, type NodeKey } from 'lexical';
import { createContext, useContext } from 'react';
import { $styleAmong } from './block-style-dom.ts';
import type { BlockStyle, BlockStyles } from './block-style-model.ts';
import { useBlockLook } from './use-block-look.ts';

export const noStyles: BlockStyles = {};

export const BlockStylesContext = createContext<BlockStyles>(noStyles);

/** The host's `codeBlockWrap`, for code blocks without a choice of their own. */
export const HostWrapContext = createContext(true);

/** The style a block shows right now, or null for the built-in look. */
export function useBlockStyle(blockKey: NodeKey): BlockStyle | null {
  const [editor] = useLexicalComposerContext();
  const styles = useContext(BlockStylesContext);
  // Grouping changes the style as well, and it always comes with a new look.
  useBlockLook(blockKey);
  return editor.getEditorState().read(() => {
    const node = $getNodeByKey(blockKey);
    return node ? $styleAmong(styles, node) : null;
  });
}

export { useLocalizedText } from './use-localized-text.ts';
