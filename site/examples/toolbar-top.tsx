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
        $createTextNode('The train leaves at 9:05 from platform 4.')
      ),
      $createParagraphNode().append(
        $createTextNode('Leo has the tickets. Mina brings the camera.')
      )
    );
}

export default function ToolbarTopExample() {
  return <Editor toolbarPosition="top" className="h-72" seed={$seed} />;
}
