'use client';

import { Button, ToggleButton } from '@heroui/react';
import {
  ImageStyleButton,
  ImageToolbar,
  useEditorMessages,
  useImageToolbar,
} from 'heroui-editor';
import {
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartVertical,
  Trash2,
} from 'lucide-react';

const sizes = [
  { width: 40, label: 'S' },
  { width: 70, label: 'M' },
  { width: 100, label: 'L' },
];

const aligns = [
  { id: 'start', icon: AlignStartVertical },
  { id: 'center', icon: AlignCenterVertical },
  { id: 'end', icon: AlignEndVertical },
] as const;

const toggle =
  'size-9 min-w-9 rounded-lg data-[selected=true]:bg-default data-[selected=true]:text-foreground';

function Bar() {
  const { can, image, remove, setAlign, setWidth } = useImageToolbar();
  const { alignments, image: labels } = useEditorMessages();
  return (
    <div className="flex items-center gap-0.5">
      {aligns.map(({ id, icon: Icon }) => (
        <ToggleButton
          key={id}
          isIconOnly
          variant="ghost"
          aria-label={alignments[id]}
          className={toggle}
          isDisabled={!can.align}
          isSelected={(image.align ?? 'start') === id}
          onPress={() => setAlign(id)}
        >
          <Icon aria-hidden="true" className="size-4" />
        </ToggleButton>
      ))}
      <span aria-hidden="true" className="mx-1 h-5 w-px bg-separator" />
      {sizes.map(({ width, label }) => (
        <ToggleButton
          key={width}
          isIconOnly
          variant="ghost"
          aria-label={labels.sizeOf.replace('{width}', String(width))}
          className={`${toggle} text-sm`}
          isDisabled={!can.width}
          isSelected={image.displayWidth === width}
          onPress={() =>
            setWidth(image.displayWidth === width ? undefined : width)
          }
        >
          {label}
        </ToggleButton>
      ))}
      <span aria-hidden="true" className="mx-1 h-5 w-px bg-separator" />
      <ImageStyleButton className="size-9 min-w-9 rounded-lg" />
      <Button
        isIconOnly
        variant="ghost"
        aria-label={labels.remove}
        className="size-9 min-w-9 rounded-lg"
        onPress={remove}
      >
        <Trash2 aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}

/** Position and three sizes in one row above the image. */
export function ImageBar() {
  return (
    <ImageToolbar
      data-editor-overlay=""
      className="rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay"
    >
      <Bar />
    </ImageToolbar>
  );
}
