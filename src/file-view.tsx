import type { NodeKey } from 'lexical';
import { Trash2 } from 'lucide-react';
import { fileClasses } from './block-classes.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { FileLink } from './file-link.tsx';
import type { EditorFile } from './file-source.ts';
import { IconAction, UploadCard } from './upload-card.tsx';
import { useFileBlock } from './use-file-block.ts';

export default function FileView({
  nodeKey,
  file,
  upload,
}: {
  nodeKey: NodeKey;
  file: EditorFile;
  upload: string;
}) {
  const { editor, editable, remove, frame } = useFileBlock(nodeKey);
  const { files } = useEditorMessages();
  return (
    <div
      {...frame}
      className="rounded-lg data-selected:outline-2 data-selected:outline-focus"
    >
      {file.src ? (
        <div className={fileClasses.box}>
          <FileLink file={file} />
          {editable ? (
            <IconAction label={files.remove} icon={Trash2} onPress={remove} />
          ) : null}
        </div>
      ) : (
        <UploadCard
          editor={editor}
          editable={editable}
          name={file.name}
          id={upload}
          remove={remove}
        />
      )}
    </div>
  );
}
