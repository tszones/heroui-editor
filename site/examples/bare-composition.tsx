import { $convertFromMarkdownString } from '@lexical/markdown';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalExtensionComposer } from '@lexical/react/LexicalExtensionComposer';
import { herouiEditorExtension, markdownTransformers } from 'heroui-editor';
import { defineExtension } from 'lexical';

import { useExampleActions } from './use-example-actions.ts';

const bareCompositionExtension = defineExtension({
  name: 'site/bare-composition',
  dependencies: [herouiEditorExtension],
  register: (editor) => {
    editor.update(
      () => {
        $convertFromMarkdownString(
          '- [x] Fallback checkbox\n- [ ] Click and type Space',
          markdownTransformers
        );
      },
      { discrete: true }
    );
    return () => {};
  },
});

export default function BareCompositionExample() {
  const label = useExampleActions().composition.bare;
  return (
    <LexicalExtensionComposer
      extension={bareCompositionExtension}
      contentEditable={null}
    >
      <div className="relative overflow-hidden rounded-xl border border-separator bg-surface">
        <ContentEditable
          aria-label={label}
          className="min-h-40 px-5 py-4 text-sm leading-7 outline-none"
        />
      </div>
    </LexicalExtensionComposer>
  );
}
