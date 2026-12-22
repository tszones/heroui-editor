import { $createHeadingNode } from '@lexical/rich-text';
import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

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
