import type { LexicalEditor } from 'lexical';

// Bundlers replace this expression, so production builds drop the check.
declare const process: { env: { NODE_ENV?: string } };

/** What an `Editor` remembers while Lexical editors come and go inside it. */
export interface OpenedEditor {
  /** The editor that has the document. */
  editor: LexicalEditor | null;
  /** How many editors had it before. */
  before: number;
}

export const nothingOpened = (): OpenedEditor => ({ editor: null, before: 0 });

/** A switch of blocks makes one new editor. One on every render is a mistake. */
export function checkRebuilt({ before }: OpenedEditor): void {
  if (process.env.NODE_ENV === 'production' || before !== 3) return;
  console.error(
    '[heroui-editor] "nodes" or "extensions" has new entries on every render, so the editor starts again each time: the text stays, the caret and undo are lost. Call defineBlock, defineCommand and defineTrigger, and write node classes, outside the component.'
  );
}
