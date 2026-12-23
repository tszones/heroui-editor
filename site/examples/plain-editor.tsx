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
        $createTextNode('Lunch is at 12:30 on Thursday.')
      ),
      $createParagraphNode().append(
        $createTextNode('The room is on the third floor, next to the library.')
      )
    );
}

export default function PlainEditorExample() {
  return (
    <Editor
      toolbar={false}
      slashMenu={false}
      selectionToolbar={false}
      className="h-44"
      seed={$seed}
    />
  );
}
