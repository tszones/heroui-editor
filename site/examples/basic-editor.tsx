import { Editor, type EditorProps } from 'heroui-editor';

export const previewOptions: Pick<
  EditorProps,
  'toolbar' | 'statusBar' | 'readOnly' | 'blockHandle'
> = {
  toolbar: true,
  statusBar: false,
  readOnly: false,
  blockHandle: false,
};

export default function BasicEditorExample(props: EditorProps) {
  return (
    <Editor
      className="h-72"
      placeholder="Start writing. Type / to insert a block."
      {...props}
    />
  );
}
