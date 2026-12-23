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
        $createTextNode('Select '),
        $createTextNode('the release notes').toggleFormat('bold'),
        $createTextNode(' and paste a web address to link the selected words.')
      ),
      $createParagraphNode().append(
        $createTextNode('Or paste the address here on its own. ')
      )
    );
}

export default function LinkPasteExample() {
  return <Editor seed={$seed} className="h-56" />;
}
