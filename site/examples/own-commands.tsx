import { Editor } from 'heroui-editor';
import { today } from '../registry/command-today.tsx';
import { variables } from '../registry/trigger-variables.tsx';

const extensions = [today, variables];

export default function OwnCommandsExample() {
  return <Editor extensions={extensions} className="h-72" />;
}
