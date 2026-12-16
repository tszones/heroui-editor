import { $convertFromMarkdownString } from '@lexical/markdown';
import { Editor, markdownTransformers } from 'heroui-editor';

function $seed() {
  $convertFromMarkdownString(
    [
      '| Task | Owner | Status |',
      '| --- | --- | --- |',
      '| Draft | Mina | Done |',
      '| Review | Leo | In progress |',
      '',
      'Click a cell, then open Table actions to add a row or column.',
    ].join('\n'),
    markdownTransformers
  );
}

export default function TablesExample() {
  return <Editor seed={$seed} className="h-80" />;
}
