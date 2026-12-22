import { Button, ToggleButton, Tooltip } from '@heroui/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Captions,
  Columns2,
  Download,
  ExternalLink,
  Link2,
  type LucideIcon,
  Palette,
  RefreshCw,
  TextSearch,
  Trash2,
} from 'lucide-react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { type ImageAlign, imageAligns } from './image-layout.ts';
import { useImageToolbar } from './image-toolbar-context.ts';

export const imageButtonClass =
  'size-8 min-w-8 rounded-md pointer-coarse:size-11 pointer-coarse:min-w-11';

function ToolButton({
  icon: Icon,
  label,
  onPress,
  isSelected,
  className,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  /** Leave out for an action that has no on and off. */
  isSelected?: boolean;
  className?: string;
}) {
  const shared = {
    'aria-label': label,
    className: cn(imageButtonClass, className),
    isIconOnly: true as const,
    onPress,
    size: 'sm' as const,
    variant: 'ghost' as const,
  };
  const icon = <Icon aria-hidden="true" className="size-4 rtl:-scale-x-100" />;
  return (
    <Tooltip delay={600}>
      {isSelected === undefined ? (
        <Button {...shared}>{icon}</Button>
      ) : (
        <ToggleButton {...shared} isSelected={isSelected}>
          {icon}
        </ToggleButton>
      )}
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip>
  );
}

export const alignIcons: Record<ImageAlign, LucideIcon> = {
  start: AlignLeft,
  center: AlignCenter,
  end: AlignRight,
};

/** Start, center and end. Hidden where the image has no space beside it. */
export function ImageAlignButtons({ className }: { className?: string }) {
  const { alignments } = useEditorMessages();
  const { image, can, setAlign } = useImageToolbar();
  if (!can.align) return null;
  return imageAligns.map((align) => (
    <ToolButton
      key={align}
      icon={alignIcons[align]}
      label={alignments[align]}
      isSelected={(image.align ?? 'start') === align}
      className={className}
      onPress={() => setAlign(align)}
    />
  ));
}

interface ControlProps {
  className?: string;
}

/** Side by side with its neighbor. Renders nothing without one. */
export function ImageRowButton(props: ControlProps) {
  const { image: labels } = useEditorMessages();
  const { can, isInRow, toggleRow } = useImageToolbar();
  return can.row ? (
    <ToolButton
      {...props}
      icon={Columns2}
      label={labels.sideBySide}
      isSelected={isInRow}
      onPress={toggleRow}
    />
  ) : null;
}

/** Puts the caret in the caption. */
export function ImageCaptionButton(props: ControlProps) {
  const { image: labels } = useEditorMessages();
  const { hasCaption, editCaption } = useImageToolbar();
  return (
    <ToolButton
      {...props}
      icon={Captions}
      label={labels.caption}
      isSelected={hasCaption}
      onPress={editCaption}
    />
  );
}

export function ImageAltButton(props: ControlProps) {
  const { image: labels } = useEditorMessages();
  const { image, show } = useImageToolbar();
  return (
    <ToolButton
      {...props}
      icon={TextSearch}
      label={labels.altLabel}
      isSelected={image.altText !== ''}
      onPress={() => show('alt')}
    />
  );
}

export function ImageLinkButton(props: ControlProps) {
  const { commands } = useEditorMessages();
  const { image, show } = useImageToolbar();
  return (
    <ToolButton
      {...props}
      icon={Link2}
      label={commands.link}
      isSelected={image.link !== undefined}
      onPress={() => show('link')}
    />
  );
}

/** Renders nothing until the image has a link. */
export function ImageOpenLinkButton(props: ControlProps) {
  const { image: labels } = useEditorMessages();
  const { image, openLink } = useImageToolbar();
  return image.link ? (
    <ToolButton
      {...props}
      icon={ExternalLink}
      label={labels.openLink}
      onPress={openLink}
    />
  ) : null;
}

/** Renders nothing unless the host offers styles for images. */
export function ImageStyleButton(props: ControlProps) {
  const { blockStyles } = useEditorMessages();
  const { can, openStyles } = useImageToolbar();
  return can.style ? (
    <ToolButton
      {...props}
      icon={Palette}
      label={blockStyles.open}
      onPress={openStyles}
    />
  ) : null;
}

export function ImageReplaceButton(props: ControlProps) {
  const { image: labels } = useEditorMessages();
  const { show } = useImageToolbar();
  return (
    <ToolButton
      {...props}
      icon={RefreshCw}
      label={labels.replace}
      onPress={() => show('replace')}
    />
  );
}

export function ImageDownloadButton(props: ControlProps) {
  const { image: labels } = useEditorMessages();
  const { can, download } = useImageToolbar();
  return can.download ? (
    <ToolButton
      {...props}
      icon={Download}
      label={labels.download}
      onPress={download}
    />
  ) : null;
}

export function ImageDeleteButton(props: ControlProps) {
  const { image: labels } = useEditorMessages();
  const { remove } = useImageToolbar();
  return (
    <ToolButton
      {...props}
      icon={Trash2}
      label={labels.remove}
      onPress={remove}
    />
  );
}
