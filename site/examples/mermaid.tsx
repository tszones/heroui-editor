import { $createCodeNode } from '@lexical/code';
import { Editor } from 'heroui-editor';
import { $createTextNode, $getRoot } from 'lexical';

const diagram = `flowchart LR
  A[Draft] --> B{Ready?}
  B -->|yes| C[Publish]
  B -->|not yet| D[Revise]
  D --> A`;

function $seed() {
  $getRoot()
    .clear()
    .append($createCodeNode('mermaid').append($createTextNode(diagram)));
}

export default function MermaidExample() {
  return <Editor seed={$seed} className="h-[30rem]" />;
}
