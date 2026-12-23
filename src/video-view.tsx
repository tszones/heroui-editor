import { Button, Dropdown, Label } from '@heroui/react';
import { $getNodeByKey, HISTORY_PUSH_TAG, type NodeKey } from 'lexical';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { fileClasses, videoBox, videoClasses } from './block-classes.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { FileLink } from './file-link.tsx';
import { type EditorVideo, videoWidths } from './file-source.ts';
import { IconAction, UploadCard } from './upload-card.tsx';
import { useFileBlock } from './use-file-block.ts';
import { usePercent } from './use-percent.ts';
import { VideoNode } from './video-node.tsx';

function WidthMenu({
  width,
  onChange,
}: {
  width: number;
  onChange: (width: number) => void;
}) {
  const { files } = useEditorMessages();
  const percent = usePercent();
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        aria-label={`${files.width}: ${percent(width)}`}
        className="px-2 tabular-nums"
      >
        {percent(width)}
      </Button>
      <Dropdown.Popover data-editor-overlay="" className="min-w-28">
        <Dropdown.Menu
          aria-label={files.width}
          selectionMode="single"
          selectedKeys={[String(width)]}
          onAction={(key) => onChange(Number(key))}
        >
          {videoWidths.map((value) => (
            <Dropdown.Item
              key={value}
              id={String(value)}
              textValue={percent(value)}
            >
              <Label>{percent(value)}</Label>
              <Dropdown.ItemIndicator />
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

export function VideoContent({
  video,
  failed,
  onFailed,
}: {
  video: EditorVideo;
  failed: boolean;
  onFailed?: () => void;
}) {
  const { files } = useEditorMessages();
  if (failed)
    return (
      <div className={fileClasses.box}>
        <div className="min-w-0 flex-1">
          <FileLink file={video} />
          <span
            role="alert"
            className="block ps-8 text-xs text-danger-soft-foreground"
          >
            {files.cannotPlay}
          </span>
        </div>
      </div>
    );
  return (
    // biome-ignore lint/a11y/useMediaCaption: The writer's file may have captions inside; there is no separate track to offer.
    <video
      controls
      playsInline
      preload="metadata"
      src={video.src}
      aria-label={video.name || undefined}
      style={{ aspectRatio: videoBox(video).aspectRatio }}
      className={videoClasses.video}
      onError={onFailed}
    />
  );
}

export default function VideoView({
  nodeKey,
  video,
  upload,
}: {
  nodeKey: NodeKey;
  video: EditorVideo;
  upload: string;
}) {
  const { editor, editable, remove, frame } = useFileBlock(nodeKey);
  const { files } = useEditorMessages();
  const [failedSource, setFailedSource] = useState('');
  const outline =
    'rounded-lg data-selected:outline-2 data-selected:outline-focus';
  if (!video.src)
    return (
      <div {...frame} className={outline}>
        <UploadCard
          editor={editor}
          editable={editable}
          name={video.name}
          id={upload}
          remove={remove}
        />
      </div>
    );
  const failed = failedSource === video.src;
  const resize = (displayWidth: number) => {
    if (!editor.isEditable()) return;
    editor.update(
      () => {
        const node = $getNodeByKey(nodeKey);
        if (node instanceof VideoNode) node.setLayout({ displayWidth });
      },
      { tag: HISTORY_PUSH_TAG }
    );
  };
  return (
    <div
      {...frame}
      className={`${videoClasses.frame} ${outline}`}
      style={{ width: failed ? undefined : videoBox(video).width }}
    >
      <VideoContent
        video={video}
        failed={failed}
        onFailed={() => setFailedSource(video.src)}
      />
      {editable ? (
        <div
          className={`absolute end-1 top-1 flex rounded-lg border border-separator bg-overlay p-0.5 text-overlay-foreground shadow-overlay ${failed ? '' : 'pointer-fine:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 group-data-selected:opacity-100'}`}
        >
          {failed ? null : (
            <WidthMenu width={video.displayWidth ?? 100} onChange={resize} />
          )}
          <IconAction label={files.remove} icon={Trash2} onPress={remove} />
        </div>
      ) : null}
    </div>
  );
}
