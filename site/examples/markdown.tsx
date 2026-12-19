import { Button, TextArea } from '@heroui/react';
import { $convertFromMarkdownString } from '@lexical/markdown';
import {
  Editor,
  exportMarkdown,
  importMarkdown,
  markdownTransformers,
} from 'heroui-editor';
import type { LexicalEditor } from 'lexical';
import { useId, useState } from 'react';

import { useExampleActions } from './use-example-actions.ts';

const initialMarkdown =
  '## Release notes\n\n- [x] Write the draft\n- [ ] Share with the team\n\nA **small** update worth sharing.';

function $seed() {
  $convertFromMarkdownString(initialMarkdown, markdownTransformers);
}

export default function MarkdownExample() {
  const actions = useExampleActions().markdown;
  const sourceId = useId();
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [source, setSource] = useState(initialMarkdown);

  return (
    <div className="flex flex-col gap-3">
      <Editor seed={$seed} onEditorReady={setEditor} className="h-72" />
      <label
        htmlFor={sourceId}
        className="flex flex-col gap-2 text-xs text-muted"
      >
        {actions.source}
        <TextArea
          id={sourceId}
          aria-label={actions.source}
          className="min-h-40 font-mono text-xs leading-5"
          value={source}
          onChange={(event) => setSource(event.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          isDisabled={!editor}
          onPress={() => editor && setSource(exportMarkdown(editor))}
        >
          {actions.export}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          isDisabled={!editor}
          onPress={() => editor && importMarkdown(editor, source)}
        >
          {actions.import}
        </Button>
      </div>
    </div>
  );
}
