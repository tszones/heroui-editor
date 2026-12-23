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
        $createTextNode('The new cover arrived this morning.')
      ),
      $createParagraphNode().append(
        $createTextNode('It looks better in print than on screen.')
      )
    );
}

export default function SimpleEditorExample() {
  return <Editor toolbar="compact" className="h-44" seed={$seed} />;
}
