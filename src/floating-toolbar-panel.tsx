import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { FORMAT_TEXT_COMMAND } from 'lexical';
import {
  Bold,
  Code,
  Highlighter,
  Italic,
  Link2,
  Strikethrough,
  Underline,
} from 'lucide-react';

import type { InlineFormat } from './blocks.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useSelectionState } from './use-selection-state.ts';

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

export function FloatingToolbarPanel({ onLink }: { onLink: () => void }) {
  const [editor] = useLexicalComposerContext();
  const { selection } = useSelectionState();
  const messages = useEditorMessages();

  return (
    <div className="flex items-center gap-0.5">
      {formats.map(({ format, Icon }) => (
        <button
          key={format}
          type="button"
          aria-label={messages.formats[format]}
          aria-pressed={selection[format]}
          onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)}
          className="inline-flex size-7 items-center justify-center rounded-md text-foreground hover:bg-default aria-pressed:bg-default"
        >
          <Icon className="size-3.5" />
        </button>
      ))}
      <span aria-hidden className="mx-1 h-4 w-px bg-separator" />
      <button
        type="button"
        aria-label={messages.commands.link}
        onClick={onLink}
        className="inline-flex size-7 items-center justify-center rounded-md text-foreground hover:bg-default"
      >
        <Link2 className="size-3.5" />
      </button>
    </div>
  );
}
