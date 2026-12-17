import { $convertFromMarkdownString } from '@lexical/markdown';
import { Editor, markdownTransformers } from 'heroui-editor';

function $seed() {
  $convertFromMarkdownString(
    [
      '| Task | Owner | Status |',
      '| --- | --- | --- |',
      '| Draft | Mina | Done |',
      '| Review | Leo | In progress |',
      '| 发布说明 | 小林 | 检查长文本与窄屏下的局部横向滚动。 |',
      '| Reference | Docs | https://example.com/a-long-reference-that-stays-inside-the-table |',
      '',
      'Click a cell, then open Table actions to add a row or column.',
    ].join('\n'),
    markdownTransformers
  );
}

export default function TablesExample() {
  return <Editor seed={$seed} className="h-80" />;
}
