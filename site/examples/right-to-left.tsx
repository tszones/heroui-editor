import { Editor } from 'heroui-editor';
import { ar } from 'heroui-editor/locales/ar';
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
        $createTextNode('هذه ملاحظات المسودة الأولى.')
      )
    );
}

export default function RightToLeft() {
  return (
    <Editor
      aria-label="ملاحظات"
      seed={$seed}
      className="h-72"
      blockHandle
      statusBar
      messages={ar}
    />
  );
}
