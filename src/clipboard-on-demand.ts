import type { LexicalEditor } from 'lexical';
import { warmDocumentParts } from './document-parts-store.ts';
import { whenIdle } from './when-idle.ts';

const signals = ['pointerdown', 'focusin', 'keydown', 'dragenter'] as const;

/**
 * Downloads the converters after the first paint, or in a read-only document
 * when somebody touches the text to select it. Until then copying and pasting
 * work the way Lexical does them.
 */
export function registerClipboardOnDemand(editor: LexicalEditor): () => void {
  return editor.registerRootListener((root) => {
    if (!root) return;
    const stopIdle = editor.isEditable()
      ? whenIdle(warmDocumentParts)
      : undefined;
    for (const signal of signals)
      root.addEventListener(signal, warmDocumentParts);
    return () => {
      stopIdle?.();
      for (const signal of signals)
        root.removeEventListener(signal, warmDocumentParts);
    };
  });
}
