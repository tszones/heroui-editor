import { $convertFromMarkdownString } from '@lexical/markdown';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalExtensionComposer } from '@lexical/react/LexicalExtensionComposer';
import {
  ChecklistCheckboxLayer,
  CodeBlockControls,
  EditorToolbar,
  FloatingToolbar,
  herouiEditorExtension,
  markdownTransformers,
  SlashMenu,
} from 'heroui-editor';
import { defineExtension } from 'lexical';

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
  return (
    <LexicalExtensionComposer
      extension={customCompositionExtension}
      contentEditable={null}
    >
      <div className="overflow-hidden rounded-xl border border-separator bg-surface">
        <EditorToolbar />
        <div className="relative">
          <ContentEditable
            aria-label="Custom document"
            className="min-h-56 px-5 py-4 text-sm leading-7 outline-none"
          />
          <ChecklistCheckboxLayer />
          <CodeBlockControls />
          <SlashMenu />
          <FloatingToolbar />
        </div>
      </div>
    </LexicalExtensionComposer>
  );
}
