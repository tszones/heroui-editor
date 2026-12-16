import { Editor } from 'heroui-editor';

export default function SlashMenuExample() {
  return (
    <Editor
      toolbar={false}
      floatingToolbar={false}
      className="h-64"
      placeholder="Type / to insert a block, or /heading to filter."
    />
  );
}
