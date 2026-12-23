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
        $createTextNode('Two chairs are missing from the meeting room.')
      ),
      $createParagraphNode().append(
        $createTextNode('The front desk will order them on Monday.')
      )
    );
}

export default function SlashMenuDisabledExample() {
  return <Editor slashMenu={false} className="h-56" seed={$seed} />;
}
