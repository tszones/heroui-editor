import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode(
          'Select a few words in this sentence to open the selection toolbar.'
        )
      ),
      $createParagraphNode().append(
        $createTextNode('Make them bold, add a link, or try combining formats.')
      )
    );
}

export default function FloatingToolbarExample() {
  return <Editor toolbar={false} seed={$seed} className="h-56" />;
}
