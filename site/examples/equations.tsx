import { $createEquationNode, Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode('For a circle of radius '),
        $createEquationNode('r', true),
        $createTextNode(', the area is')
      ),
      $createEquationNode('A = \\pi r^2'),
      $createParagraphNode()
    );
}

export default function Equations() {
  return <Editor ariaLabel="Geometry notes" className="h-64" seed={$seed} />;
}
