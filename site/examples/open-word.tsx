import { Editor } from 'heroui-editor';
import { wordFiles } from 'heroui-editor/word';

const extensions = [wordFiles()];

export default function OpenWordExample() {
  return <Editor extensions={extensions} placeholder="" className="h-72" />;
}
