import { Button, Dropdown, Label } from '@heroui/react';
import {
  Check,
  ChevronDown,
  Columns2,
  Download,
  Ellipsis,
  ExternalLink,
  type LucideIcon,
  Palette,
  RefreshCw,
  TextSearch,
} from 'lucide-react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import {
  type ImageAlign,
  type ImageWidth,
  imageAligns,
} from './image-layout.ts';
import { useImageToolbar } from './image-toolbar-context.ts';
import { alignIcons, imageButtonClass } from './image-toolbar-controls.tsx';
import { usePercent } from './use-percent.ts';

const itemClass =
  'rounded-md [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:min-h-11!';

/** The same choice in one button, for a narrow toolbar. */
export function ImageAlignMenu({ className }: { className?: string }) {
  const { alignments, commands } = useEditorMessages();
  const { image, can, setAlign } = useImageToolbar();
  if (!can.align) return null;
  const current = image.align ?? 'start';
  const Icon = alignIcons[current];
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label={`${commands.alignment}: ${alignments[current]}`}
        className={cn(imageButtonClass, className)}
      >
        <Icon aria-hidden="true" className="size-4 rtl:-scale-x-100" />
      </Button>
      <Dropdown.Popover data-editor-overlay="">
        <Dropdown.Menu
          aria-label={commands.alignment}
          onAction={(key) => setAlign(key as ImageAlign)}
        >
          {imageAligns.map((align) => (
            <ChoiceItem
              key={align}
              id={align}
              label={alignments[align]}
              isActive={align === current}
            />
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

const CheckMark = () => (
  <Check className="ms-auto size-3.5 text-accent-soft-foreground" />
);

function ChoiceItem({
  id,
  label,
  isActive,
}: {
  id: string;
  label: string;
  isActive: boolean;
}) {
  return (
    <Dropdown.Item id={id} textValue={label} className={itemClass}>
      <Label>{label}</Label>
      {isActive ? <CheckMark /> : null}
    </Dropdown.Item>
  );
}

const widthChoices = {
  original: undefined,
  text: 100,
  wide: 'wide',
  full: 'full',
} as const satisfies Record<string, ImageWidth | undefined>;
type WidthChoice = keyof typeof widthChoices;
const widthNames = Object.keys(widthChoices) as WidthChoice[];

/**
 * Original size, text width, and wider ones where the page has room. Hidden in a
 * row, where the pictures share the width.
 */
export function ImageWidthMenu({ className }: { className?: string }) {
  const { image: labels } = useEditorMessages();
  const { image, can, setWidth } = useImageToolbar();
  if (!can.width) return null;
  const names: Record<WidthChoice, string> = {
    original: labels.originalSize,
    text: labels.textWidth,
    wide: labels.wide,
    full: labels.fullWidth,
  };
  const { displayWidth } = image;
  const choices = widthNames.filter(
    (choice) => typeof widthChoices[choice] !== 'string' || can.bleed
  );
  const preset = widthNames.find(
    (choice) => widthChoices[choice] === displayWidth
  );
  const percent = usePercent();
  const current = preset ? names[preset] : percent(Number(displayWidth));
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        aria-label={`${labels.resize}: ${current}`}
        className={cn(
          'h-8 min-w-0 gap-1 rounded-md px-2 [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:h-11',
          className
        )}
      >
        <span className="truncate tabular-nums">{current}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-3.5 shrink-0 text-muted"
        />
      </Button>
      <Dropdown.Popover data-editor-overlay="">
        <Dropdown.Menu
          aria-label={labels.resize}
          onAction={(key) => setWidth(widthChoices[key as WidthChoice])}
        >
          {choices.map((choice) => (
            <ChoiceItem
              key={choice}
              id={choice}
              label={names[choice]}
              isActive={choice === preset}
            />
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

/** Alt text, row, open link, replace and download in one menu, for a narrow toolbar. */
export function ImageMoreMenu({ className }: { className?: string }) {
  const { image: labels, blockStyles } = useEditorMessages();
  const toolbar = useImageToolbar();
  const { image, can, show, isInRow } = toolbar;
  const items: [string, LucideIcon, () => void, boolean, boolean?][] = [
    [labels.altLabel, TextSearch, () => show('alt'), true],
    [blockStyles.open, Palette, toolbar.openStyles, can.style],
    [labels.sideBySide, Columns2, toolbar.toggleRow, can.row, isInRow],
    [labels.openLink, ExternalLink, toolbar.openLink, Boolean(image.link)],
    [labels.replace, RefreshCw, () => show('replace'), true],
    [labels.download, Download, toolbar.download, can.download],
  ];
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label={labels.more}
        className={cn(imageButtonClass, className)}
      >
        <Ellipsis aria-hidden="true" className="size-4" />
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="bottom end">
        <Dropdown.Menu aria-label={labels.more}>
          {items.map(([label, Icon, onAction, shown, isOn]) =>
            shown ? (
              <Dropdown.Item
                key={label}
                id={label}
                textValue={label}
                className={itemClass}
                onAction={onAction}
              >
                <Icon
                  aria-hidden="true"
                  className="size-4 text-muted rtl:-scale-x-100"
                />
                <Label>{label}</Label>
                {isOn ? <CheckMark /> : null}
              </Dropdown.Item>
            ) : null
          )}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
