import { getPeerDependencyFromEditor } from '@lexical/extension';
import type { AnyLexicalExtension, LexicalEditor } from 'lexical';

/**
 * Lexical's own extensions for text, lists, tables, links and code each bring
 * its second HTML importer, which does nothing in this editor and weighs more
 * than they do. The `plain-*.ts` extensions connect the same parts without it.
 *
 * A host can still pass Lexical's extension, for example to configure it. Then
 * that one does the work, and ours only adds the nodes.
 */
export const unlessPresent =
  (name: string, register: (editor: LexicalEditor) => () => void) =>
  (editor: LexicalEditor): (() => void) =>
    getPeerDependencyFromEditor<AnyLexicalExtension>(editor, name)
      ? () => {}
      : register(editor);
