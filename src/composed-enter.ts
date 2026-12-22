import type { LexicalEditor } from 'lexical';

/**
 * Android keyboards that compose every word send Enter as part of the word, and
 * Chrome splits the block before the editor hears of it. Lexical undoes that,
 * unless more than 100 ms went by since the last key: then it takes the emptied
 * half for an edit and the whole line is gone. A slow phone needs that long to
 * split a block, so say that a key was pressed before Lexical looks at the page.
 */
export function registerComposedEnter(editor: LexicalEditor): () => void {
  return editor.registerRootListener((root) => {
    const view = root?.ownerDocument.defaultView;
    if (!root || !view) return;
    const onInput = (event: Event) => {
      const { inputType, data } = event as InputEvent;
      if (inputType !== 'insertCompositionText' || !data?.endsWith('\n'))
        return;
      if (event.composedPath().includes(root))
        root.dispatchEvent(new Event('textInput'));
    };
    // The page changes are looked at as soon as the first listener returns.
    view.addEventListener('input', onInput, true);
    return () => view.removeEventListener('input', onInput, true);
  });
}
