import { LexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { createEditor, type LexicalEditor } from 'lexical';
import { useContext } from 'react';
import { warnOld } from './deprecation.ts';

const missing = (name: string) =>
  `[heroui-editor] ${name} found no editor. Put it inside <Editor>, for example in its \`toolbar\` or among its children. A hook also takes the instance from onEditorReady as \`editor\`.`;

export const missingEditorError = missing('This control');

/** The editor around a component. Lexical's own hook fails without naming ours. */
export function useEditorComposer(): LexicalEditor {
  const context = useContext(LexicalComposerContext);
  if (!context) throw new Error(missingEditorError);
  return context[0];
}

export interface EditorInstanceOptions {
  /**
   * From `onEditorReady`, for a component outside `Editor`. Pass `null` until
   * then: it counts as an empty document.
   */
  editor?: LexicalEditor | null;
}

let blank: LexicalEditor | undefined;

/** The editor around a component, or the one that was passed in. */
export function useEditorInstance(
  name: string,
  given?: EditorInstanceOptions | LexicalEditor
): LexicalEditor {
  const context = useContext(LexicalComposerContext);
  const isInstance = given !== undefined && 'getEditorState' in given;
  if (isInstance) warnOld(`${name}(editor)`, `${name}({ editor })`);
  const editor = isInstance ? given : (given?.editor ?? context?.[0]);
  if (editor) return editor;
  if (isInstance || given?.editor !== null) throw new Error(missing(name));
  blank ??= createEditor();
  return blank;
}
