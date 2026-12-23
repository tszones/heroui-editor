import { Editor } from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
} from 'heroui-editor/runtime';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode('Mina found the missing screenshots.')
      ),
      $createParagraphNode().append(
        $createTextNode('They are in the shared folder, sorted by date.')
      )
    );
}

export default function CompactEditorExample() {
  return <Editor toolbar={false} className="h-44" seed={$seed} />;
}
