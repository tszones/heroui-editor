import { Editor } from 'heroui-editor';

export default function SlashMenuDisabledExample() {
  return (
    <Editor
      slashMenu={false}
      className="h-56"
      placeholder="Type / here. It stays as text; the toolbar is still available."
    />
  );
}
