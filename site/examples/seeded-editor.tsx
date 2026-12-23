import { Editor } from 'heroui-editor';
import {
  $createHeadingNode,
  $createListItemNode,
  $createListNode,
  $createParagraphNode,
  $createQuoteNode,
  $createTextNode,
  $getRoot,
} from 'heroui-editor/runtime';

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
