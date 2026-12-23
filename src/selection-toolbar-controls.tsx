import { Button, Dropdown, Label } from '@heroui/react';
import {
  Check,
  Code,
  Ellipsis,
  Highlighter,
  Link2,
  type LucideIcon,
  MessageSquare,
  RemoveFormatting,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
} from 'lucide-react';
import { toggleInlineFormat } from './block-commands.ts';
import type { InlineFormat } from './blocks.ts';
import { clearInlineFormatting } from './clear-formatting.ts';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { allowedFormats } from './format-access.ts';
import { IconButton } from './icon-button.tsx';
import { useSelectionToolbar } from './selection-toolbar-context.tsx';
import { useEditorSelector } from './use-editor-selector.ts';

const iconButtonClassName = 'size-8 min-w-8 rounded-md';

/** Opens the link field. Renders nothing where a link cannot be applied. */
export function SelectionLinkButton({ className }: { className?: string }) {
  const { can, openLink } = useSelectionToolbar();
  const { commands } = useEditorMessages();
  const linked = useEditorSelector((state) => state.selection.linkUrl !== null);
  if (!can.link) return null;
  return (
    <IconButton
      label={commands.link}
      icon={Link2}
      shortcut="link"
      isFilled={linked}
      className={className}
      onPress={openLink}
    />
  );
}

/** Opens the comment field. Renders nothing unless comments are turned on. */
export function SelectionCommentButton({ className }: { className?: string }) {
  const { can, openComment } = useSelectionToolbar();
  const { comments } = useEditorMessages();
  if (!can.comment) return null;
  return (
    <IconButton
      label={comments.add}
      icon={MessageSquare}
      className={className}
      onPress={openComment}
    />
  );
}

const formatIcons: Partial<Record<InlineFormat, LucideIcon>> = {
  underline: Underline,
  strikethrough: Strikethrough,
  code: Code,
  highlight: Highlighter,
  subscript: Subscript,
  superscript: Superscript,
};

const defaultFormats: readonly InlineFormat[] = ['subscript', 'superscript'];

/** Formats that have no button of their own, plus clear formatting. */
export function SelectionMoreMenu({
  formats: wanted = defaultFormats,
  className,
}: {
  formats?: readonly InlineFormat[];
  className?: string;
}) {
  const { can, editor } = useSelectionToolbar();
  const { formats: labels, moreFormats } = useEditorMessages();
  const selection = useEditorSelector((state) => state.selection);
  if (!can.inline) return null;
  const formats = allowedFormats(editor, wanted);
  const active = formats.filter((format) => selection[format]);
  return (
    <Dropdown>
      <Button
        isIconOnly
        size="sm"
        variant={active.length > 0 ? 'secondary' : 'ghost'}
        aria-label={moreFormats.label}
        className={cn(iconButtonClassName, className)}
      >
        <Ellipsis aria-hidden="true" className="size-4" />
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="bottom end">
        <Dropdown.Menu
          aria-label={moreFormats.label}
          selectionMode="multiple"
          selectedKeys={active}
          onAction={(key) => {
            const format = formats.find((entry) => entry === key);
            if (format) toggleInlineFormat(editor, format);
            else clearInlineFormatting(editor);
          }}
        >
          {formats.map((format) => {
            const Icon = formatIcons[format] ?? Highlighter;
            return (
              <Dropdown.Item
                key={format}
                id={format}
                textValue={labels[format]}
                className="rounded-md"
              >
                <Icon aria-hidden="true" className="size-4 text-muted" />
                <Label>{labels[format]}</Label>
                {selection[format] ? (
                  <Check aria-hidden="true" className="ms-auto size-4" />
                ) : null}
              </Dropdown.Item>
            );
          })}
          <Dropdown.Item
            id="clear"
            textValue={moreFormats.clear}
            className="rounded-md"
          >
            <RemoveFormatting
              aria-hidden="true"
              className="size-4 text-muted"
            />
            <Label>{moreFormats.clear}</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
