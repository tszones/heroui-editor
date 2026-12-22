import { $createCodeNode } from '@lexical/code';
import { Editor } from 'heroui-editor';
import { $createTextNode, $getRoot } from 'lexical';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createCodeNode('typescript').append(
        $createTextNode(
          'function greet(name: string) {\n  // Greet the caller by name.\n  const message = "Hello, " + name;\n\n  return message;\n}'
        )
      )
    );
}

export default function CodeBlockExample() {
  return <Editor seed={$seed} className="h-72" />;
}
