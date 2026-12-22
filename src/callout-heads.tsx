import { createPortal } from 'react-dom';
import { CalloutNode } from './callout-node.ts';
import { CalloutHead } from './document-parts-on-demand.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { useNodeSlots } from './use-node-slots.ts';

/** Heads of all callouts, outside the text Lexical manages. */
export function CalloutHeads() {
  const editor = useEditorComposer();
  const heads = useNodeSlots(CalloutNode, ':scope > [data-callout-head]');
  return Array.from(heads, ([key, head]) =>
    createPortal(<CalloutHead editor={editor} blockKey={key} />, head, key)
  );
}
