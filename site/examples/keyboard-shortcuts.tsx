import { Editor } from 'heroui-editor';

export default function KeyboardShortcutsExample() {
  return (
    <Editor
      toolbar={false}
      floatingToolbar={false}
      className="h-64"
      placeholder=""
    />
  );
}
