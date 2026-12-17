import { $createHeadingNode } from '@lexical/rich-text';
import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createHeadingNode('h3').append(
        $createTextNode('A document in three blocks')
      ),
      $createParagraphNode().append(
        $createTextNode(
          'Hover or tap this paragraph. Open the grip to insert a block below it.'
        )
      ),
      $createParagraphNode().append(
        $createTextNode(
          'Drag to reorder. For keyboard access, press Alt + Shift + B, then Enter or the arrow keys.'
        )
      )
    );
}

export default function BlockGutterExample() {
  return <Editor blockHandle seed={$seed} className="h-80" />;
}
