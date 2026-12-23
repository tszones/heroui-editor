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
        $createTextNode('Thanks for the quick reply.')
      ),
      $createParagraphNode().append(
        $createTextNode('Friday works for me. I will bring the printed copies.')
      )
    );
}

export default function ToolbarBottomExample() {
  return <Editor toolbarPosition="bottom" className="h-72" seed={$seed} />;
}
