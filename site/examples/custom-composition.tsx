import { $convertFromMarkdownString } from '@lexical/markdown';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalExtensionComposer } from '@lexical/react/LexicalExtensionComposer';
import {
  ChecklistCheckboxLayer,
  CodeBlockControls,
  EditorSelectionToolbar,
  EditorSlashMenu,
  EditorToolbar,
  herouiEditorExtension,
  markdownTransformers,
} from 'heroui-editor';
import { defineExtension } from 'lexical';

import { useExampleActions } from './use-example-actions.ts';

const customCompositionExtension = defineExtension({
  name: 'site/custom-composition',
  dependencies: [herouiEditorExtension],
  register: (editor) => {
    editor.update(
      () => {
        $convertFromMarkdownString(
          '- [x] Check the shortcuts\n- [ ] Add a screenshot',
          markdownTransformers
        );
      },
      { discrete: true }
    );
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
