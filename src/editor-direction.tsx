import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getRoot, HISTORY_MERGE_TAG, RootNode } from 'lexical';
import { useEffect, useLayoutEffect } from 'react';
import { useLocale } from 'react-aria-components';

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Keeps Lexical's root direction aligned with the React Aria locale.
 *
 * Lexical gives top-level blocks `dir="auto"` whenever the root has no
 * explicit direction. That lets an empty paragraph or neutral/Latin input flip
 * an Arabic editor back to LTR, so the locale direction must live on the root
 * and be re-applied after any editor state replacement.
 */
export function EditorDirection() {
  const [editor] = useLexicalComposerContext();
  const { direction } = useLocale();
  const resolved = direction === 'rtl' ? 'rtl' : 'ltr';

  useIsomorphicLayoutEffect(() => {
    const apply = () => {
      const root = $getRoot();
      if (root.getDirection() !== resolved) root.setDirection(resolved);
    };
    editor.update(apply, { tag: HISTORY_MERGE_TAG });
    return editor.registerNodeTransform(RootNode, apply);
  }, [editor, resolved]);

  return null;
}
