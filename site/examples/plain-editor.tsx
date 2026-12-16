import { Editor } from 'heroui-editor';

export default function PlainEditorExample() {
  return (
    <Editor
      toolbar={false}
      slashMenu={false}
      floatingToolbar={false}
      className="h-44"
      placeholder="A plain writing surface. Markdown shortcuts still work."
    />
  );
}
