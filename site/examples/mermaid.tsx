import { $createCodeNode } from '@lexical/code';
import { Editor } from 'heroui-editor';
import { $createTextNode, $getRoot } from 'lexical';

const diagram = `flowchart LR
  A[Fence language] --> B{mermaid?}
  B -->|yes| C[Diagram under the source]
  B -->|no| D[Prism highlighting]`;

function $seed() {
  $getRoot()
    .clear()
    .append($createCodeNode('mermaid').append($createTextNode(diagram)));
}

export default function MermaidExample() {
  return <Editor seed={$seed} className="h-[30rem]" />;
}
