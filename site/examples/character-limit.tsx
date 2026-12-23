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
        $createTextNode(
          'Review the changes before publishing the new release notes.'
        )
      )
    );
}

export default function CharacterLimit() {
  return <Editor seed={$seed} className="h-64" maxLength={48} />;
}
