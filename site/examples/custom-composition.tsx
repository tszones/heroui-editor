import {
  ChecklistCheckboxLayer,
  CodeBlockControls,
  EditorSelectionToolbar,
  EditorSlashMenu,
  EditorToolbar,
  herouiEditorExtension,
  importMarkdown,
} from 'heroui-editor';
import {
  ContentEditable,
  defineExtension,
  LexicalExtensionComposer,
} from 'heroui-editor/runtime';

import { useExampleActions } from './use-example-actions.ts';

const customCompositionExtension = defineExtension({
  name: 'site/custom-composition',
  dependencies: [herouiEditorExtension],
  register: (editor) => {
    importMarkdown(editor, '- [x] Check the shortcuts\n- [ ] Add a screenshot');
    return () => {};
  },
});

export default function CustomCompositionExample() {
  const label = useExampleActions().composition.custom;
  return (
    <LexicalExtensionComposer
      extension={customCompositionExtension}
      contentEditable={null}
    >
      <div className="overflow-hidden rounded-xl border border-separator bg-surface">
        <EditorToolbar />
        <div className="relative">
          <ContentEditable
            aria-label={label}
            className="min-h-56 px-5 py-4 text-sm leading-7 outline-none"
          />
          <ChecklistCheckboxLayer />
          <CodeBlockControls />
          <EditorSlashMenu />
          <EditorSelectionToolbar />
        </div>
      </div>
    </LexicalExtensionComposer>
  );
}
