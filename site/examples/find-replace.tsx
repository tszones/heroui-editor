import { $convertFromMarkdownString } from '@lexical/markdown';
import { Editor, markdownTransformers } from 'heroui-editor';

function $seed() {
  $convertFromMarkdownString(
    [
      '## Release checklist',
      '',
      'Draft the notes, review the draft with Mina, then publish the draft.',
      '',
      '- Draft the changelog',
      '- Share the draft',
      '',
      '| Step | Owner |',
      '| --- | --- |',
      '| Draft | Mina |',
      '| Review | Leo |',
      '',
      'Press Ctrl or Command F to search this document, and open the replace row',
      'to change every draft at once.',
    ].join('\n'),
    markdownTransformers
  );
}

export default function FindReplaceExample() {
  return <Editor seed={$seed} className="h-80" />;
}
