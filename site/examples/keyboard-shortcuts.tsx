import { Editor } from 'heroui-editor';

export default function KeyboardShortcutsExample() {
  return (
    <Editor
      toolbar={false}
      floatingToolbar={false}
      className="h-64"
      placeholder="Try ## and Space for a heading, - and Space for a list, or Ctrl/⌘ B."
    />
  );
}
