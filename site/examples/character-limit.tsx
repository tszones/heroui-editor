import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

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
  return (
    <Editor
      ariaLabel="Short description"
      seed={$seed}
      className="h-64"
      maxLength={48}
    />
  );
}
