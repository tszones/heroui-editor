import { Button, Dropdown, Label, Tooltip } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import {
  Baseline,
  CaseSensitive,
  Check,
  ChevronDown,
  Highlighter,
  Type,
} from 'lucide-react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import {
  applyTextStyle,
  type ColorName,
  currentHighlight,
  fontFamilies,
  fontSizes,
  highlightColors,
  type TextStyleState,
  textColors,
} from './text-style.ts';
import type { SelectionState } from './use-selection-state.ts';

const styles = {
  fontFamily: { icon: CaseSensitive, options: fontFamilies },
  fontSize: { icon: Type, options: fontSizes },
  color: { icon: Baseline, options: textColors },
  backgroundColor: { icon: Highlighter, options: highlightColors },
} as const;

function useStyleLabels(property: keyof TextStyleState) {
  const { colors, writing } = useEditorMessages();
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

function Swatch({
  property,
  value,
}: {
  property: keyof TextStyleState;
  value: string;
}) {
  const fallback = property === 'color' ? 'var(--foreground)' : 'transparent';
  return (
    <span
      aria-hidden
      className="size-3.5 rounded-sm border border-separator"
      style={{ background: value || fallback }}
    />
  );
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
        <Dropdown.Menu
          aria-label={label}
          onAction={(key) =>
            applyTextStyle(editor, {
              [property]: key === 'default' ? '' : String(key),
            })
          }
        >
          {options.map((option) => (
            <Dropdown.Item
              key={option.id || 'default'}
              id={option.id || 'default'}
              textValue={option.label}
              className="rounded-md"
            >
              {color ? <Swatch property={property} value={option.id} /> : null}
              <Label
                style={
                  property === 'fontFamily'
                    ? { fontFamily: option.id }
                    : undefined
                }
              >
                {option.label}
              </Label>
              {selected === option.id ? (
                <Check className="ms-auto size-4" />
              ) : null}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

export function TextStyleControls({
  editor,
  selection,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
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
