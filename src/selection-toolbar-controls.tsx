import { Button, Dropdown, Label, Tooltip } from '@heroui/react';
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
import { clearInlineFormatting, toggleInlineFormat } from './block-commands.ts';
import type { InlineFormat } from './blocks.ts';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useSelectionToolbar } from './selection-toolbar-context.tsx';
import { ShortcutTip, useShortcut } from './shortcuts.tsx';
import { useEditorSelector } from './use-editor-selector.ts';

const iconButtonClassName = 'size-8 min-w-8 rounded-md';

/** Opens the link field. Renders nothing where a link cannot be applied. */
export function SelectionLinkButton({ className }: { className?: string }) {
  const { can, openLink } = useSelectionToolbar();
  const { commands } = useEditorMessages();
  const linked = useEditorSelector((state) => state.selection.linkUrl !== null);
  const { text, render } = useShortcut('link');
  if (!can.link) return null;
  return (
    <Tooltip delay={600}>
      <Button
        render={render}
        isIconOnly
        size="sm"
        variant={linked ? 'secondary' : 'ghost'}
        aria-label={commands.link}
        className={cn(iconButtonClassName, className)}
        onPress={openLink}
      >
        <Link2 aria-hidden="true" className="size-4" />
      </Button>
      <Tooltip.Content>
        <ShortcutTip label={commands.link} text={text} />
      </Tooltip.Content>
    </Tooltip>
  );
}

/** Opens the comment field. Renders nothing unless comments are turned on. */
export function SelectionCommentButton({ className }: { className?: string }) {
  const { can, openComment } = useSelectionToolbar();
  const { comments } = useEditorMessages();
  if (!can.comment) return null;
  return (
    <Tooltip delay={600}>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={comments.add}
        className={cn(iconButtonClassName, className)}
        onPress={openComment}
      >
        <MessageSquare aria-hidden="true" className="size-4" />
      </Button>
      <Tooltip.Content>{comments.add}</Tooltip.Content>
    </Tooltip>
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
  formats = defaultFormats,
  className,
}: {
  formats?: readonly InlineFormat[];
  className?: string;
}) {
  const { can, editor } = useSelectionToolbar();
  const { formats: labels, moreFormats } = useEditorMessages();
  const selection = useEditorSelector((state) => state.selection);
  if (!can.inline) return null;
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
