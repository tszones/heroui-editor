import type { LexicalEditor } from 'lexical';
import { isBlockAllowed } from './block-access.ts';
import { blockSpec } from './block-registry.ts';
import { CalloutNode } from './callout-node.ts';
import { PullQuoteNode } from './pull-quote-node.ts';
import { SplitBlockNode } from './split-block.ts';

/** Match menus and commands to the nodes and blocks allowed by the host. */
export function supportsBlock(editor: LexicalEditor, id: string): boolean {
  if (!isBlockAllowed(editor, id)) return false;
  if (id === 'callout') return editor.hasNodes([CalloutNode]);
  if (id === 'pullQuote') return editor.hasNodes([PullQuoteNode]);
  return (
    blockSpec(id)?.surface !== 'regions' || editor.hasNodes([SplitBlockNode])
  );
}
