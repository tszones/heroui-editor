import { Button, Separator, ToggleButton } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { FORMAT_TEXT_COMMAND } from 'lexical';
import {
  Bold,
  Code,
  Highlighter,
  Italic,
  Link2,
  MessageSquare,
  Strikethrough,
  Underline,
} from 'lucide-react';

import type { InlineFormat } from '../../../src/blocks.ts';
import { useEditorMessages } from '../../../src/editor-messages.tsx';
import { useSelectionState } from '../../../src/use-selection-state.ts';

const formats: Array<{
  format: InlineFormat;
  Icon: typeof Bold;
}> = [
  { format: 'bold', Icon: Bold },
  { format: 'italic', Icon: Italic },
  { format: 'underline', Icon: Underline },
  { format: 'strikethrough', Icon: Strikethrough },
  { format: 'code', Icon: Code },
  { format: 'highlight', Icon: Highlighter },
];

export function HeroToolbar({
  onLink,
  onComment,
}: {
  onLink: () => void;
  onComment?: () => void;
}) {
  const [editor] = useLexicalComposerContext();
  const { selection } = useSelectionState();
  const messages = useEditorMessages();

  return (
    <div className="flex items-center gap-0.5">
      {formats.map(({ format, Icon }) => (
        <ToggleButton
          key={format}
          size="sm"
          variant="ghost"
          isIconOnly
          aria-label={messages.formats[format]}
          isSelected={selection[format]}
          className="size-8 min-w-8 rounded-md"
          onPress={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)}
        >
          <Icon className="size-4" aria-hidden="true" />
        </ToggleButton>
      ))}
      <Separator
        orientation="vertical"
        isDecorative
        className="mx-1 h-4 self-center"
      />
      <Button
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label={messages.commands.link}
        className="size-8 min-w-8 rounded-md"
        onPress={onLink}
      >
        <Link2 className="size-4" aria-hidden="true" />
      </Button>
      {onComment ? (
        <Button
          size="sm"
          variant="ghost"
          isIconOnly
          aria-label={messages.comments.add}
          className="size-8 min-w-8 rounded-md"
          onPress={onComment}
        >
          <MessageSquare className="size-4" aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}
