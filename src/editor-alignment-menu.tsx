import { AlignmentMenu } from './block-format-controls.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { useEditorSelector } from './use-editor-selector.ts';

/** Alignment menu for the selection, usable in any toolbar. */
export function EditorAlignmentMenu() {
  const editor = useEditorComposer();
  const alignment = useEditorSelector((state) => state.selection.alignment);
  return <AlignmentMenu editor={editor} alignment={alignment} />;
}
