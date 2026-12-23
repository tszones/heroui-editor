'use client';

import { Button, Slider } from '@heroui/react';
import { useLocalizedText } from 'heroui-editor/extend';
import { Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';

export type AudioLook = 'line' | 'card';

const words = {
  back: { en: 'Back 15 seconds', 'zh-CN': '后退 15 秒' },
  failed: {
    en: 'This file cannot be played',
    'zh-CN': '这个文件播放不了',
  },
  forward: { en: 'Forward 30 seconds', 'zh-CN': '前进 30 秒' },
  pause: { en: 'Pause', 'zh-CN': '暂停' },
  play: { en: 'Play', 'zh-CN': '播放' },
  position: { en: 'Position', 'zh-CN': '播放位置' },
  speed: { en: 'Speed', 'zh-CN': '播放速度' },
};
const speeds = [1, 1.25, 1.5, 2, 0.75];

function clock(seconds: number): string {
  const [hours, minutes, rest] = [seconds / 3600, (seconds / 60) % 60, seconds];
  const tail = String(Math.floor(rest % 60)).padStart(2, '0');
  const middle = String(Math.floor(minutes));
  return hours >= 1
    ? `${Math.floor(hours)}:${middle.padStart(2, '0')}:${tail}`
    : `${middle}:${tail}`;
}

function usePlayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState({
    isPlaying: false,
    hasFailed: false,
    at: 0,
    length: 0,
    speed: 1,
  });
  const read = () => {
    const element = audio.current;
    if (!element) return;
    const { paused, currentTime, duration, playbackRate, error } = element;
    setState({
      isPlaying: !paused,
      hasFailed: error !== null,
      at: currentTime,
      length: Number.isFinite(duration) ? duration : 0,
      speed: playbackRate,
    });
  };
  const change = (act: (element: HTMLAudioElement) => void) => () => {
    if (audio.current) act(audio.current);
    read();
  };
  return {
    ...state,
    toggle: change((element) => {
      // A refusal arrives as an error of the element.
      if (element.paused) element.play().catch(() => {});
      else element.pause();
    }),
    seek: (at: number) =>
      change((element) => {
        element.currentTime = Math.min(Math.max(0, at), state.length);
      })(),
    faster: change((element) => {
      const next = speeds.indexOf(element.playbackRate) + 1;
      element.playbackRate = speeds[next % speeds.length];
    }),
    events: {
      ref: audio,
      onPlay: read,
      onPause: read,
      onTimeUpdate: read,
      onLoadedMetadata: read,
      onDurationChange: read,
      onError: read,
    },
  };
}
type Player = ReturnType<typeof usePlayer>;

function PlayButton({ player }: { player: Player }) {
  const text = useLocalizedText();
  const Icon = player.isPlaying ? Pause : Play;
  return (
    <Button
      isIconOnly
      aria-label={text(player.isPlaying ? words.pause : words.play)}
      onPress={player.toggle}
      className="shrink-0 pointer-coarse:size-11"
    >
      <Icon aria-hidden="true" className="size-4 fill-current" />
    </Button>
  );
}

function Position({ player }: { player: Player }) {
  const text = useLocalizedText();
  const { at, length, seek } = player;
  return (
    <Slider
      aria-label={text(words.position)}
      minValue={0}
      maxValue={length || 1}
      step={0.1}
      value={Math.min(at, length || 1)}
      isDisabled={!length}
      onChange={(value) => seek(Number(value))}
      formatOptions={{
        style: 'unit',
        unit: 'second',
        unitDisplay: 'long',
        maximumFractionDigits: 0,
      }}
      className="w-full gap-0"
    >
      <Slider.Track className="h-1.5! border-x-[7px]!">
        <Slider.Fill />
        {/* Small to look at, large enough for a finger. */}
        <Slider.Thumb className="size-3.5! rounded-full! before:absolute before:-inset-4 after:hidden" />
      </Slider.Track>
    </Slider>
  );
}

function Times({ player: { at, length } }: { player: Player }) {
  return (
    <span
      dir="ltr"
      className="shrink-0 text-xs whitespace-nowrap text-muted tabular-nums"
    >
      {`${clock(at)} / ${clock(length)}`}
    </span>
  );
}

function Controls({ player }: { player: Player }) {
  const text = useLocalizedText();
  const skip = (seconds: number) => {
    const Icon = seconds < 0 ? RotateCcw : RotateCw;
    return (
      <Button
        isIconOnly
        variant="ghost"
        aria-label={text(seconds < 0 ? words.back : words.forward)}
        isDisabled={!player.length}
        onPress={() => player.seek(player.at + seconds)}
        className="pointer-coarse:size-11"
      >
        <Icon aria-hidden="true" className="size-4" />
      </Button>
    );
  };
  return (
    <div dir="ltr" className="mt-3 flex items-center gap-1">
      <Times player={player} />
      <span className="flex-1" />
      {skip(-15)}
      <PlayButton player={player} />
      {skip(30)}
      <span className="flex flex-1 justify-end">
        <Button
          size="sm"
          variant="ghost"
          aria-label={`${text(words.speed)} ${player.speed}×`}
          onPress={player.faster}
          className="tabular-nums pointer-coarse:min-h-11"
        >
          {`${player.speed}×`}
        </Button>
      </span>
    </div>
  );
}

export const frame = 'rounded-xl bg-surface shadow-surface';
const titles: Record<AudioLook, string> = {
  line: 'min-w-0 flex-1 font-medium',
  card: 'mb-4 text-lg font-semibold',
};

/** Plays a file with the controls of the page, around the title. */
export function AudioPlayer({
  src,
  look,
  children,
}: {
  src: string;
  look: AudioLook;
  children?: ReactNode;
}) {
  const text = useLocalizedText();
  const player = usePlayer();
  const isCard = look === 'card';
  return (
    <div className={`${frame} ${isCard ? 'p-5' : 'flex gap-4 p-4'}`}>
      <audio {...player.events} src={src} preload="metadata" />
      {isCard ? null : <PlayButton player={player} />}
      <div className="min-w-0 flex-1">
        <div className={isCard ? '' : 'mb-2 flex items-baseline gap-4'}>
          <div className={titles[look]}>{children}</div>
          {isCard ? null : <Times player={player} />}
        </div>
        <Position player={player} />
        {isCard ? <Controls player={player} /> : null}
        {player.hasFailed ? (
          <p role="alert" className="mt-2 text-sm text-danger-soft-foreground">
            {text(words.failed)}
          </p>
        ) : null}
      </div>
    </div>
  );
}
