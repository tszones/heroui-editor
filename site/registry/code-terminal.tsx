'use client';

import {
  BlockCaption,
  BlockStyleButton,
  BlockStylePreview,
  type CodeBlockStyle,
  type CodeHeaderProps,
  CopyCodeButton,
  useLocalizedText,
} from 'heroui-editor';

const words = { title: { en: 'Terminal', 'zh-CN': '终端' } };

const prompt = /^\s*\$ /;
const hasPrompts = (lines: readonly string[]) =>
  lines.some((line) => prompt.test(line));
/** A command that ends in a backslash goes on in the next line. */
const continues = (line: string | undefined) => line?.endsWith('\\') ?? false;

/** Lines that are commands. Without any `$` in the text, every line is one. */
function commandLines(source: string): string[] {
  const lines = source.split('\n');
  if (!hasPrompts(lines)) return lines;
  let inCommand = false;
  return lines.filter((line, index) => {
    inCommand = prompt.test(line) || (inCommand && continues(lines[index - 1]));
    return inCommand;
  });
}

function Header({ blockKey }: CodeHeaderProps) {
  const text = useLocalizedText();
  return (
    <span className="mb-2 grid h-8 select-none grid-cols-[1fr_auto_1fr] items-center font-sans text-xs text-muted">
      <BlockCaption
        blockKey={blockKey}
        label={text(words.title)}
        className="col-start-2 text-center"
      />
      <span className="col-start-3 -me-2 flex justify-end">
        <BlockStyleButton blockKey={blockKey} />
        <CopyCodeButton compact blockKey={blockKey} />
      </span>
    </span>
  );
}

/** Always dark. Commands get a prompt; copying leaves out prompts and output. */
export const terminalCode: CodeBlockStyle = {
  block: 'code',
  id: 'terminal',
  label: { en: 'Terminal', 'zh-CN': '终端' },
  preview: (
    <BlockStylePreview>
      <rect
        x="1.75"
        y="1.75"
        width="42.5"
        height="26.5"
        rx="4"
        fill="currentColor"
      />
      <path d="m9 10 5 5-5 5M18 20h9" stroke="var(--overlay)" strokeWidth="2" />
    </BlockStylePreview>
  ),
  className:
    'dark rounded-xl border border-separator bg-background px-4 pt-1.5 pb-4 text-foreground [--code-pb:1rem] [--code-fill:var(--background)]',
  Header,
  lineMark: (line, index, lines) =>
    hasPrompts(lines) || !line.trim() || continues(lines[index - 1])
      ? null
      : { sign: '$' },
  copyText: (source) =>
    commandLines(source)
      .map((line) => line.replace(prompt, ''))
      .join('\n'),
};
