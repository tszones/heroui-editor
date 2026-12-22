import { Editor } from 'heroui-editor';

export default function AllowedBlocks() {
  return (
    <Editor blocks={['bullet', 'number', 'quote', 'code']} className="h-64" />
  );
}
