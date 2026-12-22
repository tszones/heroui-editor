import { $createListItemNode, $createListNode } from '@lexical/list';
import { $createHeadingNode, $createQuoteNode } from '@lexical/rich-text';
import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createHeadingNode('h2').append($createTextNode('Release notes')),
      $createParagraphNode().append(
        $createTextNode('A few things worth sharing with the team.')
      ),
      $createListNode('bullet').append(
        $createListItemNode().append($createTextNode('Draft the announcement')),
        $createListItemNode().append(
          $createTextNode('Review the changes together')
        )
      ),
      $createQuoteNode().append(
        $createTextNode('Keep it clear. Ship something useful.')
      )
    );
}

export default function SeededEditorExample() {
  return <Editor seed={$seed} statusBar className="h-80" />;
}
