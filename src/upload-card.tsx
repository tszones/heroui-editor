import { Button, Label, ProgressBar } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import {
  CircleAlert,
  FileText,
  type LucideIcon,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';
import { fileClasses } from './block-classes.ts';
import type { EditorMessages } from './editor-messages.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { cancelUpload, retryUpload, useUpload } from './upload-store.ts';

export function IconAction({
  label,
  icon: Icon,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
}) {
  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label={label}
      onPress={onPress}
    >
      <Icon className="size-4" />
    </Button>
  );
}

type Files = EditorMessages['files'];

function Progress({
  name,
  percent,
  files,
}: {
  name: string;
  percent?: number;
  files: Files;
}) {
  return (
    <ProgressBar
      size="sm"
      value={percent}
      isIndeterminate={percent === undefined}
      aria-label={files.uploading.replace('{name}', name)}
      className="min-w-0 flex-1"
    >
      <Label className="wrap-anywhere">{name}</Label>
      {percent === undefined ? null : <ProgressBar.Output />}
      <ProgressBar.Track className="bg-foreground/15">
        <ProgressBar.Fill />
      </ProgressBar.Track>
    </ProgressBar>
  );
}

/** A block without an address yet: on its way, failed, or left behind. */
export function UploadCard({
  editor,
  editable,
  name,
  id,
  remove,
}: {
  editor: LexicalEditor;
  editable: boolean;
  name: string;
  id: string;
  remove: () => void;
}) {
  const { files } = useEditorMessages();
  const upload = useUpload(editor, id);
  const cancel = () => {
    cancelUpload(editor, id);
    remove();
  };
  if (upload && upload.status !== 'failed')
    return (
      <div className={fileClasses.box}>
        <FileText className={fileClasses.icon} />
        <Progress name={name} percent={upload.percent} files={files} />
        {editable ? (
          <IconAction label={files.cancel} icon={X} onPress={cancel} />
        ) : null}
      </div>
    );
  // Readers cannot add the file again, so they see nothing.
  if (!upload && !editable) return null;
  const reason = upload
    ? (upload.message ?? files[upload.failure ?? 'failed'])
    : files.unfinished;
  return (
    <div className={fileClasses.box}>
      <CircleAlert className="size-5 shrink-0 text-danger" />
      <div className="min-w-0 flex-1">
        <span className={fileClasses.name}>{name}</span>
        <span
          role="alert"
          className="block text-xs text-danger-soft-foreground wrap-anywhere"
        >
          {reason}
        </span>
      </div>
      {editable ? (
        <div className="flex shrink-0 items-center">
          {upload ? (
            <IconAction
              label={files.retry}
              icon={RotateCw}
              onPress={() => retryUpload(editor, id)}
            />
          ) : null}
          <IconAction label={files.remove} icon={Trash2} onPress={remove} />
        </div>
      ) : null}
    </div>
  );
}
