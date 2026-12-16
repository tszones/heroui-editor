import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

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
      ariaLabel="ملاحظات"
      locale="ar"
      seed={$seed}
      placeholder="اكتب هنا"
      className="h-48"
      toolbar={false}
      slashMenu={false}
      floatingToolbar={false}
      emoji={false}
      statusBar
      messages={{
        writing: {
          word: 'كلمة',
          words: 'كلمات',
          character: 'حرف',
          characters: 'أحرف',
        },
      }}
    />
  );
}
