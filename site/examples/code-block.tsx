import { Editor } from 'heroui-editor';

const code = `\`\`\`typescript
function greet(name: string) {
  // Greet the caller by name.
  const message = "Hello, " + name;

  return message;
}
\`\`\``;

export default function CodeBlockExample() {
  return <Editor defaultValue={code} className="h-72" />;
}
