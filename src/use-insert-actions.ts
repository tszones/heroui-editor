import type { LexicalEditor } from 'lexical';
import { useContext, useMemo } from 'react';
import { FeedbackNode, RubyNode } from './annotation-nodes.tsx';
import { isBlockAllowed } from './block-access.ts';
import { hasCommands } from './defined-commands.tsx';
import { definedSpecs } from './defined-specs.ts';
import { acceptsFiles, FilePickerContext, fileItems } from './file-commands.ts';
import { FootnoteNode } from './footnote-node.tsx';
import { type InsertAction, insertActions } from './insert-actions.ts';
import { InsertOptions } from './insert-options.ts';

/** What this editor offers, by its nodes, its options and the host's blocks. */
export function useInsertActions(editor: LexicalEditor) {
  const { emoji, embeds, equations, dictation } = useContext(InsertOptions);
  return useMemo(() => {
    const feedback = editor.hasNode(FeedbackNode);
    const offered: Record<InsertAction, boolean> = {
      date: true,
      footnote: editor.hasNode(FootnoteNode),
      emoji,
      equation: equations,
      embed: embeds,
      ruby: editor.hasNode(RubyNode),
      poll: feedback,
      review: feedback,
      dictation,
    };
    return insertActions.filter(
      ({ id }) => offered[id] && isBlockAllowed(editor, id)
    );
  }, [editor, emoji, embeds, equations, dictation]);
}

/** False when the Insert menu would be empty. */
export function useHasInserts(editor: LexicalEditor): boolean {
  const actions = useInsertActions(editor);
  const uploads = useContext(FilePickerContext);
  return (
    actions.length > 0 ||
    hasCommands(editor, 'menu') ||
    definedSpecs(editor).some(({ offMenu }) => !offMenu) ||
    (uploads && fileItems.some(({ id }) => acceptsFiles(editor, id)))
  );
}
