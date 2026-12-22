import { $createHeadingNode } from '@lexical/rich-text';
import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createHeadingNode('h2').append($createTextNode('Agenda for Thursday')),
      $createParagraphNode().append(
        $createTextNode('Read the draft, choose a cover, set the date.')
      )
    );
}

export default function KeyboardShortcutsExample() {
  return (
    <Editor
      toolbar={false}
      selectionToolbar={false}
      className="h-64"
      seed={$seed}
    />
  );
}
