import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { createPortal } from 'react-dom';
import { CalloutNode } from './callout-node.ts';
import { CalloutHead } from './document-parts-on-demand.tsx';
import { useNodeSlots } from './use-node-slots.ts';

/** Heads of all callouts, outside the text Lexical manages. */
export function CalloutHeads() {
  const [editor] = useLexicalComposerContext();
  const heads = useNodeSlots(CalloutNode, ':scope > [data-callout-head]');
  return Array.from(heads, ([key, head]) =>
    createPortal(<CalloutHead editor={editor} blockKey={key} />, head, key)
  );
}
