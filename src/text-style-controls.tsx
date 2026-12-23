import { Button, Dropdown, Tooltip } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import {
  Baseline,
  CaseSensitive,
  ChevronDown,
  Highlighter,
  Type,
} from 'lucide-react';
import { cn } from './cn.ts';
import { useFirstMessages } from './first-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import { TextStyleList } from './panels-on-demand.tsx';
import {
  type ColorName,
  currentHighlight,
  fontFamilies,
  fontSizes,
  highlightColors,
  type TextStyleState,
  textColors,
} from './text-style.ts';

const styles = {
  fontFamily: { icon: CaseSensitive, options: fontFamilies },
  fontSize: { icon: Type, options: fontSizes },
  color: { icon: Baseline, options: textColors },
  backgroundColor: { icon: Highlighter, options: highlightColors },
} as const;

function useStyleLabels(property: keyof TextStyleState) {
  const { colors, writing } = useFirstMessages();
  const { icon, options } = styles[property];
  return {
    icon,
    label:
      property === 'backgroundColor'
        ? writing.highlightColor
        : property === 'color'
          ? writing.textColor
          : writing[property],
    custom: writing.customValue,
    options: options.map((option) => ({
      id: option.id,
      label:
        option.name in colors
          ? colors[option.name as ColorName]
          : writing[option.name as keyof typeof writing],
    })),
  };
}

/** One text style as a menu. The trigger is an icon, or the current value. */
export function TextStyleMenu({
  editor,
  property,
  selected,
  showValue = false,
  className,
}: {
  editor: LexicalEditor;
  property: keyof TextStyleState;
  selected: string;
  showValue?: boolean;
  className?: string;
}) {
  const { custom, icon: Icon, label, options } = useStyleLabels(property);
  const color = property === 'color' || property === 'backgroundColor';
  const value = options.find((item) => item.id === selected)?.label ?? custom;
  if (!isFormatAllowed(editor, property)) return null;
  return (
    <Dropdown>
      <Tooltip delay={600}>
        <Button
          isIconOnly={!showValue}
          aria-label={color ? label : label + ': ' + value}
          size="sm"
          variant={selected && !showValue ? 'secondary' : 'ghost'}
          className={cn(
            showValue
              ? 'h-8 justify-between gap-1 rounded-md px-2 font-normal'
              : 'size-8 min-w-8 rounded-md',
            className
          )}
        >
          {showValue ? (
            <>
              <span className="truncate">{value}</span>
              <ChevronDown className="size-3.5 text-muted" />
            </>
          ) : (
            <Icon className="size-4" />
          )}
        </Button>
        <Tooltip.Content>{label}</Tooltip.Content>
      </Tooltip>
      <Dropdown.Popover data-editor-overlay="">
        <TextStyleList
          editor={editor}
          property={property}
          selected={selected}
          label={label}
          options={options}
        />
      </Dropdown.Popover>
    </Dropdown>
  );
}

export function TextStyleControls({
  editor,
  selection,
}: {
  editor: LexicalEditor;
  selection: TextStyleState;
}) {
  return (
    <>
      <TextStyleMenu
        editor={editor}
        property="fontFamily"
        selected={selection.fontFamily}
      />
      <TextStyleMenu
        editor={editor}
        property="fontSize"
        selected={selection.fontSize}
      />
      <TextStyleMenu
        editor={editor}
        property="color"
        selected={selection.color}
      />
      <TextStyleMenu
        editor={editor}
        property="backgroundColor"
        selected={currentHighlight(selection.backgroundColor)}
      />
    </>
  );
}
