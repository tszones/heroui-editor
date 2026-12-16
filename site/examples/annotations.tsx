import { $createRubyNode, Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createRubyNode('東京', 'とうきょう'),
        $createTextNode(' is read as Tokyo.')
      ),
      $createParagraphNode().append(
        $createTextNode('Select 京都 and add the reading きょうと.')
      ),
      $createParagraphNode()
    );
}

export default function Annotations() {
  return <Editor seed={$seed} ariaLabel="Reading notes" className="h-64" />;
}
