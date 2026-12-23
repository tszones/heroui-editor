import { Editor } from 'heroui-editor';

const diagram = `\`\`\`mermaid
flowchart LR
  A[Draft] --> B{Ready?}
  B -->|yes| C[Publish]
  B -->|not yet| D[Revise]
  D --> A
\`\`\``;

export default function MermaidExample() {
  return <Editor defaultValue={diagram} className="h-[30rem]" />;
}
