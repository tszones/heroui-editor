import { $createHeadingNode } from '@lexical/rich-text';
import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createHeadingNode('h3').append($createTextNode('Published notes')),
      $createParagraphNode().append(
        $createTextNode('The document keeps its '),
        $createTextNode('formatting').toggleFormat('bold'),
        $createTextNode(
          ' while editing is disabled. You can still select and copy text.'
        )
      )
    );
}

export default function ReadOnlyEditorExample() {
  return <Editor readOnly seed={$seed} className="h-48" />;
}
