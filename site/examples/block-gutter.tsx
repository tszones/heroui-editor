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
          'Hover over this paragraph. Use + to insert a block below it.'
        )
      ),
      $createParagraphNode().append(
        $createTextNode(
          'Drag the grip to reorder, or focus it and use the arrow keys.'
        )
      )
    );
}

export default function BlockGutterExample() {
  return <Editor blockHandle seed={$seed} className="h-80" />;
}
