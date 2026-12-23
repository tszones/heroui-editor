import { $setListNumbering, Editor } from 'heroui-editor';
import {
  $createListItemNode,
  $createListNode,
  $createParagraphNode,
  $createTextNode,
  $getRoot,
} from 'heroui-editor/runtime';
import { useLocale } from 'react-aria-components';

const english = {
  first: ['Unpack the parts', 'Attach the legs'],
  check: 'Check that the table stands level.',
  second: ['Turn it over', 'Add the drawers'],
};

const chinese = {
  first: ['拆开零件', '装上桌腿'],
  check: '检查桌子是否放平。',
  second: ['把桌子翻过来', '装上抽屉'],
};

const $list = (items: string[]) =>
  $createListNode('number').append(
    ...items.map((item) => $createListItemNode().append($createTextNode(item)))
  );

function $seed({ first, check, second }: typeof english) {
  const start = $list(first);
  const rest = $list(second);
  $getRoot()
    .clear()
    .append(start, $createParagraphNode().append($createTextNode(check)), rest);
  $setListNumbering(start, { style: 'a' });
  $setListNumbering(rest, { continued: true });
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
