'use client';

import { Button, Input } from '@heroui/react';
import {
  BlockChoice,
  type BlockHtmlProps,
  type BlockToolbarProps,
  type BlockViewProps,
  defineBlock,
  useFilePicker,
  useLocalizedText,
} from 'heroui-editor/extend';
import {
  AudioLines,
  GalleryVerticalEnd,
  Headphones,
  RectangleHorizontal,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { type AudioLook, AudioPlayer, frame } from './audio-player';

interface AudioData {
  src: string;
  look: AudioLook;
}

const words = {
  device: { en: 'From device', 'zh-CN': '从设备选择' },
  lost: { en: 'Upload failed', 'zh-CN': '上传失败' },
  address: { en: 'Address of the audio file', 'zh-CN': '音频文件的地址' },
  look: { en: 'Look', 'zh-CN': '样式' },
  wrong: {
    en: 'Use an https:// address or a path such as /talk.mp3',
    'zh-CN': '请填 https:// 开头的网址，或 /talk.mp3 这样的路径',
  },
};
const looks = [
  {
    value: 'line',
    label: { en: 'One line', 'zh-CN': '一行' },
    icon: RectangleHorizontal,
  },
  {
    value: 'card',
    label: { en: 'With speed and skipping', 'zh-CN': '带倍速和快进' },
    icon: GalleryVerticalEnd,
  },
] as const;

/** An https address or a path of this site. Null for anything else. */
function audioSource(value: string): string | null {
  const text = value.trim();
  if (/^\/(?!\/)[^\s\\]*$/.test(text)) return text;
  try {
    const { protocol, username, password, href } = new URL(text);
    return protocol === 'https:' && !username && !password ? href : null;
  } catch {
    return null;
  }
}

function AddressField({
  value,
  onDone,
}: {
  value: string;
  onDone: (src: string) => void;
}) {
  const text = useLocalizedText();
  const files = useFilePicker('audio/*', onDone);
  const [isWrong, setWrong] = useState(false);
  const apply = (address: string): boolean => {
    const isUsable = !address.trim() || audioSource(address) !== null;
    setWrong(!isUsable);
    if (isUsable && address !== value) onDone(address.trim());
    return isUsable;
  };
  const error =
    (isWrong && words.wrong) || (files?.status === 'failed' && words.lost);
  return (
    <div className="max-w-80 min-w-0 flex-1">
      <div className="flex items-center gap-1">
        <Input
          aria-label={text(words.address)}
          aria-invalid={isWrong || undefined}
          placeholder="https://"
          dir="ltr"
          inputMode="url"
          defaultValue={value}
          onBlur={({ target }) => apply(target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !apply(event.currentTarget.value))
              event.preventDefault();
          }}
          className="h-8 w-full min-w-0 pointer-coarse:h-11"
        />
        {files ? (
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={text(words.device)}
            isPending={files.status === 'busy'}
            onPress={files.pick}
            className="shrink-0 pointer-coarse:size-11"
          >
            <Upload aria-hidden="true" className="size-4" />
          </Button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-danger-soft-foreground">
          {text(error)}
        </p>
      ) : null}
    </div>
  );
}

function AudioView(props: BlockViewProps<AudioData>) {
  const { data, update, isEditable, children } = props;
  const src = audioSource(data.src);
  if (src)
    return (
      <AudioPlayer key={src} src={src} look={data.look}>
        {children}
      </AudioPlayer>
    );
  if (!isEditable) return <div className="font-medium">{children}</div>;
  return (
    <div className={`${frame} flex flex-col gap-3 p-4`}>
      <div className="flex items-start gap-3">
        <AudioLines
          aria-hidden="true"
          className="my-1.5 size-5 shrink-0 text-muted pointer-coarse:my-3"
        />
        <AddressField
          value={data.src}
          onDone={(next) => update({ src: next })}
        />
      </div>
      <div className="font-medium">{children}</div>
    </div>
  );
}

/** Pages without scripts get the player of the browser. */
function AudioHtml({ data, children }: BlockHtmlProps<AudioData>) {
  const src = audioSource(data.src);
  if (!src) return <div className="font-medium">{children}</div>;
  return (
    <div className={`${frame} p-4`}>
      <div className="mb-3 font-medium">{children}</div>
      {/* biome-ignore lint/a11y/useMediaCaption: The text of a talk belongs in the document. */}
      <audio controls src={src} preload="none" className="w-full" />
    </div>
  );
}

function AudioToolbar({ data, update }: BlockToolbarProps<AudioData>) {
  return (
    <>
      {data.src ? (
        <AddressField
          key={data.src}
          value={data.src}
          onDone={(src) => update({ src })}
        />
      ) : null}
      <BlockChoice
        label={words.look}
        value={data.look}
        options={looks}
        onChange={(look) => update({ look })}
      />
    </>
  );
}

/** A talk, a song or an episode, played in the page. */
export const audio = defineBlock<AudioData>({
  type: 'audio',
  label: { en: 'Audio', 'zh-CN': '音频' },
  icon: Headphones,
  keywords: ['podcast', 'music', 'sound', 'mp3', '播客', '录音', '音乐'],
  content: 'text',
  placeholder: { en: 'Title', 'zh-CN': '标题' },
  data: { src: '', look: 'line' },
  View: AudioView,
  Toolbar: AudioToolbar,
  toHtml: AudioHtml,
  toMarkdown: ({ src }, text) => {
    const address = audioSource(src);
    return address ? `[${text || address}](${address})` : text;
  },
});
