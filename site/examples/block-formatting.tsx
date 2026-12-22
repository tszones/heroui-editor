import { $createListItemNode, $createListNode } from '@lexical/list';
import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

function $seed() {
  const paragraph = $createParagraphNode();
  paragraph.setFormat('center');
  paragraph.append($createTextNode('A centered paragraph'));
  $getRoot()
    .clear()
    .append(
      paragraph,
      $createListNode('bullet').append(
        $createListItemNode().append(
          $createTextNode('Click a line to change its alignment')
        ),
        $createListItemNode().append(
          $createTextNode('Use indent or Tab to nest this item')
        )
      )
    );
}

export default function BlockFormattingExample() {
  return <Editor seed={$seed} className="h-72" />;
}
