import { Editor } from 'heroui-editor';

export default function CompactEditorExample() {
  return (
    <Editor
      toolbar={false}
      className="h-44"
      placeholder="Add a note. Select text to format it, or type /."
    />
  );
}
