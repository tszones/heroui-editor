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
          'Hover or tap this paragraph. Open its handle to turn it into a heading, color it or make a copy.'
        )
      ),
      $createParagraphNode().append(
        $createTextNode(
          'Drag the handle to reorder. Without a mouse, press Ctrl + / for the menu, or Cmd + / on a Mac.'
        )
      )
    );
}

export default function BlockGutterExample() {
  return <Editor blockHandle seed={$seed} className="h-80" />;
}
