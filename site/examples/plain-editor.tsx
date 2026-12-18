import { Editor } from 'heroui-editor';

export default function PlainEditorExample() {
  return (
    <Editor
      toolbar={false}
      slashMenu={false}
      floatingToolbar={false}
      className="h-44"
      placeholder=""
    />
  );
}
