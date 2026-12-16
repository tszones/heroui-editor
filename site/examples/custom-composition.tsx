import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalExtensionComposer } from '@lexical/react/LexicalExtensionComposer';
import {
  CodeBlockControls,
  EditorToolbar,
  FloatingToolbar,
  herouiEditorExtension,
  SlashMenu,
} from 'heroui-editor';

export default function CustomCompositionExample() {
  return (
    <LexicalExtensionComposer
      extension={herouiEditorExtension}
      contentEditable={null}
    >
      <div className="overflow-hidden rounded-xl border border-separator bg-surface">
        <EditorToolbar />
        <div className="relative">
          <ContentEditable
            aria-label="Custom document"
            className="min-h-56 px-5 py-4 text-sm leading-7 outline-none"
          />
          <CodeBlockControls />
          <SlashMenu />
          <FloatingToolbar />
        </div>
      </div>
    </LexicalExtensionComposer>
  );
}
