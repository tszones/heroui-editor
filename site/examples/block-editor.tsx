import { BlockEditor, headings, links, lists } from 'heroui-editor/blocks';

const blocks = [headings, lists, links];

export default function BlockEditorExample() {
  return <BlockEditor className="h-72" blocks={blocks} placeholder="" />;
}
