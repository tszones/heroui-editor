import {
  Dropdown,
  Label,
  ToggleButton,
  ToggleButtonGroup,
} from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import {
  Ban,
  Check,
  Highlighter,
  RemoveFormatting,
  Subscript,
  Superscript,
} from 'lucide-react';
import { toggleInlineFormat } from './block-commands.ts';
import { clearInlineFormatting } from './clear-formatting.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import type { ShownRareFormats } from './more-formats.tsx';
import type { TextStyleState } from './text-style.ts';
import { setTextStyle } from './text-style-command.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { type ColorOption, useTextColors } from './use-text-colors.ts';

/** What opens under the toolbar's buttons. Import it from `panels-on-demand.tsx`. */

const swatchClassName =
  'size-8 min-w-8 rounded-md border border-separator bg-transparent text-sm font-semibold data-hovered:border-border data-hovered:bg-transparent data-selected:border-foreground data-selected:bg-transparent data-selected:text-foreground';

function Swatches({
  label,
  options,
  onChange,
  kind,
}: {
  label: string;
  options: ColorOption[];
  onChange: (value: string) => void;
  kind: 'text' | 'highlight';
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-muted">{label}</p>
      <ToggleButtonGroup
        aria-label={label}
        selectionMode="single"
        isDetached
        className="flex gap-1.5"
        selectedKeys={options
          .filter(({ isActive }) => isActive)
          .map(({ value }) => value || 'reset')}
        onSelectionChange={(keys) => {
          const [key] = keys;
          onChange(key === undefined || key === 'reset' ? '' : String(key));
        }}
      >
        {options.map((option) => (
          <ToggleButton
            isIconOnly
            size="sm"
            variant="ghost"
            key={option.value || 'reset'}
            id={option.value || 'reset'}
            aria-label={option.label}
            className={swatchClassName}
            style={
              kind === 'text'
                ? { color: option.value || undefined }
                : { background: option.value || undefined }
            }
          >
            {kind === 'text' ? (
              <span aria-hidden="true">A</span>
            ) : option.value ? null : (
              <Ban aria-hidden="true" className="size-4 text-muted" />
            )}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

export function ColorSwatches() {
  const { writing } = useEditorMessages();
  const editor = useEditorComposer();
  const colors = useTextColors();
  return (
    <>
      {isFormatAllowed(editor, 'color') ? (
        <Swatches
          kind="text"
          label={writing.textColor}
          options={colors.textOptions}
          onChange={colors.setColor}
        />
      ) : null}
      {isFormatAllowed(editor, 'backgroundColor') ? (
        <Swatches
          kind="highlight"
          label={writing.highlightColor}
          options={colors.highlightOptions}
          onChange={colors.setHighlight}
        />
      ) : null}
    </>
  );
}

const formats = [
  ['highlight', Highlighter],
  ['subscript', Subscript],
  ['superscript', Superscript],
] as const;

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

export function MoreFormatList({
  editor,
  selection,
}: {
  editor: LexicalEditor;
  selection: ShownRareFormats;
}) {
  const { formats: formatMessages, moreFormats } = useEditorMessages();
  const offered = formats.filter(([format]) => isFormatAllowed(editor, format));
  return (
    <Dropdown.Menu
      aria-label={moreFormats.label}
      onAction={(key) => {
        if (key === 'clear') return clearInlineFormatting(editor);
        const option = formats.find(([format]) => format === key);
        if (option) toggleInlineFormat(editor, option[0]);
      }}
    >
      {offered.map(([format, Icon]) => (
        <Dropdown.Item
          key={format}
          id={format}
          textValue={formatMessages[format]}
          className="rounded-md"
        >
          <Icon className="size-4 text-muted" />
          <Label>{formatMessages[format]}</Label>
          {selection[format] ? <Check className="ms-auto size-4" /> : null}
        </Dropdown.Item>
      ))}
      <Dropdown.Item
        id="clear"
        textValue={moreFormats.clear}
        className="rounded-md"
      >
        <RemoveFormatting className="size-4 text-muted" />
        <Label>{moreFormats.clear}</Label>
      </Dropdown.Item>
    </Dropdown.Menu>
  );
}

export function TextStyleList({
  editor,
  property,
  selected,
  label,
  options,
}: {
  editor: LexicalEditor;
  property: keyof TextStyleState;
  selected: string;
  label: string;
  options: readonly { id: string; label: string }[];
}) {
  const color = property === 'color' || property === 'backgroundColor';
  return (
    <Dropdown.Menu
      aria-label={label}
      onAction={(key) =>
        setTextStyle(editor, {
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
              property === 'fontFamily' ? { fontFamily: option.id } : undefined
            }
          >
            {option.label}
          </Label>
          {selected === option.id ? <Check className="ms-auto size-4" /> : null}
        </Dropdown.Item>
      ))}
    </Dropdown.Menu>
  );
}
