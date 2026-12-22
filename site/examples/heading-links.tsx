import { $createHeadingNode } from '@lexical/rich-text';
import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import { useLocale } from 'react-aria-components';

const english = [
  ['Before you start', 'Export a copy of your data and tell the team.'],
  ['Run the upgrade', 'It takes about ten minutes. Keep the page open.'],
  ['If something fails', 'Restore the copy and send us the log.'],
];

const chinese = [
  ['开始之前', '导出一份数据备份，并告诉团队。'],
  ['运行升级', '大约需要十分钟，请不要关闭页面。'],
  ['如果出错', '恢复备份，再把日志发给我们。'],
];

function $seed(sections: string[][]) {
  $getRoot()
    .clear()
    .append(
      ...sections.flatMap(([title, body]) => [
        $createHeadingNode('h2').append($createTextNode(title)),
        $createParagraphNode().append($createTextNode(body)),
      ])
    );
}

// The prefix keeps these ids apart from the headings of the page around it.
const headingLinks = { idPrefix: 'guide-' };

export default function HeadingLinksExample() {
  const isChinese = useLocale().locale.startsWith('zh');
  return (
    <Editor
      seed={() => $seed(isChinese ? chinese : english)}
      headingLinks={headingLinks}
      className="h-96"
    />
  );
}
