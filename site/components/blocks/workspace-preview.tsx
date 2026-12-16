import { Button } from '@heroui/react';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { Editor, markdownTransformers } from 'heroui-editor';
import { useState } from 'react';

function $seed() {
  $convertFromMarkdownString(
    [
      '# Field notes',
      '## Sunday on the ridge',
      'The first light reached the meadow at 6:40. We heard a woodpecker before we saw it.',
      '## Next visit',
      '- [ ] Bring the long lens',
      '- [x] Mark the trailhead on the map',
    ].join('\n\n'),
    markdownTransformers
  );
}

export function WorkspacePreview() {
  const [toolbar, setToolbar] = useState(false);
  return (
    <div className="space-y-3">
      <fieldset className="flex gap-1" aria-label="Writing layout">
        {[false, true].map((showToolbar) => (
          <Button
            key={String(showToolbar)}
            size="sm"
            aria-pressed={toolbar === showToolbar}
            variant={toolbar === showToolbar ? 'secondary' : 'ghost'}
            onPress={() => setToolbar(showToolbar)}
          >
            {showToolbar ? 'Full toolbar' : 'Focus'}
          </Button>
        ))}
      </fieldset>
      <Editor
        ariaLabel="Field notes"
        seed={$seed}
        blockHandle
        toolbar={toolbar}
        statusBar={toolbar}
        className="h-96"
        contentClassName={toolbar ? undefined : 'mx-auto max-w-xl py-8'}
      />
    </div>
  );
}
