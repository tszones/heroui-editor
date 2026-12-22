import { Button } from '@heroui/react';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { Editor, markdownTransformers } from 'heroui-editor';
import { useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';

function seedNotes(markdown: string) {
  $convertFromMarkdownString(markdown, markdownTransformers);
}

export function WorkspacePreview() {
  const copy = useMessages().blockPreviews.workspace;
  const [toolbar, setToolbar] = useState(false);
  return (
    <div className="space-y-3">
      <fieldset className="flex gap-1" aria-label={copy.layoutLabel}>
        {[false, true].map((showToolbar) => (
          <Button
            key={String(showToolbar)}
            size="sm"
            aria-pressed={toolbar === showToolbar}
            variant={toolbar === showToolbar ? 'secondary' : 'ghost'}
            onPress={() => setToolbar(showToolbar)}
          >
            {showToolbar ? copy.fullToolbar : copy.focus}
          </Button>
        ))}
      </fieldset>
      <Editor
        aria-label={copy.editorLabel}
        seed={() => seedNotes(copy.seed)}
        blockHandle
        toolbar={toolbar}
        statusBar={toolbar}
        className="h-96"
        contentClassName={toolbar ? undefined : 'mx-auto max-w-xl py-8'}
      />
    </div>
  );
}
