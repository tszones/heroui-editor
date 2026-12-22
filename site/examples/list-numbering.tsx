import { $isListNode } from '@lexical/list';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { $setListNumbering, Editor, markdownTransformers } from 'heroui-editor';
import { $getRoot } from 'lexical';
import { useLocale } from 'react-aria-components';

const english = `1. Unpack the parts
2. Attach the legs

Check that the table stands level.

1. Turn it over
2. Add the drawers`;

const chinese = `1. 拆开零件
2. 装上桌腿

检查桌子是否放平。

1. 把桌子翻过来
2. 装上抽屉`;

function $seed(steps: string) {
  $convertFromMarkdownString(steps, markdownTransformers);
  const [first, second] = $getRoot().getChildren().filter($isListNode);
  if (first) $setListNumbering(first, { style: 'a' });
  if (second) $setListNumbering(second, { continued: true });
}

export default function ListNumberingExample() {
  const isChinese = useLocale().locale.startsWith('zh');
  return (
    <Editor
      seed={() => $seed(isChinese ? chinese : english)}
      blockHandle
      contextMenu
      className="h-80"
    />
  );
}
