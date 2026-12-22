import { $convertFromMarkdownString } from '@lexical/markdown';
import { Editor, markdownTransformers } from 'heroui-editor';

function $seed() {
  $convertFromMarkdownString(
    [
      '| Task | Owner | Status |',
      '| --- | --- | --- |',
      '| Draft | Mina | Done |',
      '| Review | Leo | In progress |',
      '| Cover photo | Ada | Waiting for the printer |',
      '| Final copy | Mina | Not started |',
    ].join('\n'),
    markdownTransformers
  );
}

export default function TablesExample() {
  return <Editor seed={$seed} className="h-80" />;
}
