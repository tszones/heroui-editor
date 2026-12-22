import { Button, Separator } from '@heroui/react';
import { EditorToggleButton, useEditorMessages } from 'heroui-editor';
import {
  Bold,
  Code,
  Highlighter,
  Italic,
  Link2,
  Strikethrough,
  Underline,
} from 'lucide-react';

const formats = [
  ['bold', Bold],
  ['italic', Italic],
  ['underline', Underline],
  ['strikethrough', Strikethrough],
  ['code', Code],
  ['highlight', Highlighter],
] as const;

/** The usual selection buttons, in a bar that stays on the page. */
export function SelectionButtons({ onLink }: { onLink: () => void }) {
  const { commands } = useEditorMessages();
  return (
    <div className="flex items-center gap-0.5">
      {formats.map(([command, Icon]) => (
        <EditorToggleButton key={command} command={command}>
          <Icon className="size-4" aria-hidden="true" />
        </EditorToggleButton>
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
        aria-label={commands.link}
        className="size-8 min-w-8 rounded-md"
        onPress={onLink}
      >
        <Link2 className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
