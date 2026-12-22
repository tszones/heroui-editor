import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode(
          'Select this text. Use the fixed toolbar above to format it.'
        )
      )
    );
}

export default function FloatingToolbarDisabledExample() {
  return <Editor selectionToolbar={false} seed={$seed} className="h-56" />;
}
