import { Button, Dropdown, Label, Tooltip } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import {
  Baseline,
  CaseSensitive,
  Check,
  Highlighter,
  type LucideIcon,
  Type,
} from 'lucide-react';
import { useEditorMessages } from './editor-messages.tsx';
import {
  applyTextStyle,
  fontFamilies,
  fontSizes,
  highlightColors,
  type TextStyleState,
  textColors,
} from './text-style.ts';
import type { SelectionState } from './use-selection-state.ts';

type StyleMenuProps = {
  editor: LexicalEditor;
  label: string;
  icon: LucideIcon;
  options: readonly { id: string; label: string }[];
  property: keyof TextStyleState;
  selected: string;
};

function StyleMenu({
  editor,
  label,
  icon: Icon,
  options,
  property,
  selected,
}: StyleMenuProps) {
  const color = property === 'color' || property === 'backgroundColor';
  const value = options.find((item) => item.id === selected)?.label ?? 'Custom';
  return (
    <Dropdown>
      <Tooltip delay={600}>
        <Button
          isIconOnly
          aria-label={color ? label : label + ': ' + value}
          size="sm"
          variant={selected ? 'secondary' : 'ghost'}
          className="size-8 min-w-8 rounded-md"
        >
          <Icon className="size-4" />
        </Button>
        <Tooltip.Content>{label}</Tooltip.Content>
      </Tooltip>
      <Dropdown.Popover>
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
              {color ? (
                <span
                  aria-hidden
                  className="size-3.5 rounded-sm border border-separator"
                  style={{
                    background:
                      option.id ||
                      (property === 'color'
                        ? 'var(--foreground)'
                        : 'transparent'),
                  }}
                />
              ) : null}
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
  const { writing } = useEditorMessages();
  return (
    <>
      <StyleMenu
        editor={editor}
        label={writing.fontFamily}
        icon={CaseSensitive}
        property="fontFamily"
        options={fontFamilies}
        selected={selection.fontFamily}
      />
      <StyleMenu
        editor={editor}
        label={writing.fontSize}
        icon={Type}
        property="fontSize"
        options={fontSizes}
        selected={selection.fontSize}
      />
      <StyleMenu
        editor={editor}
        label={writing.textColor}
        icon={Baseline}
        property="color"
        options={textColors}
        selected={selection.color}
      />
      <StyleMenu
        editor={editor}
        label={writing.highlightColor}
        icon={Highlighter}
        property="backgroundColor"
        options={highlightColors}
        selected={selection.backgroundColor}
      />
    </>
  );
}
