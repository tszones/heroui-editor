import { Editor } from 'heroui-editor';
import {
  $createHeadingNode,
  $createParagraphNode,
  $createTextNode,
  $getRoot,
} from 'heroui-editor/runtime';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createHeadingNode('h2').append($createTextNode('Agenda for Thursday')),
      $createParagraphNode()
    );
}

export default function SlashMenuExample() {
  return (
    <Editor
      toolbar={false}
      selectionToolbar={false}
      className="h-64"
      seed={$seed}
    />
  );
}
