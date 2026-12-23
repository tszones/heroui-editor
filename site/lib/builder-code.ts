import { chatClasses } from './playground-chat.ts';
import type { PlaygroundConfig } from './playground-config.ts';

/** `ptBR` for `pt-BR`. The package speaks English by itself. */
export function languageExport({ locale }: PlaygroundConfig): string | null {
  if (locale === 'inherit' || locale === 'en') return null;
  return locale.replace('-', '');
}

/** The same function as in `send-button.tsx`; a test compares them. */
const sendButton = `function SendButton({
  onSend,
}: {
  onSend: (message: ComposerMessage) => unknown;
}) {
  const { composer: labels } = useEditorMessages();
  const { canSend, error, isSending, send, stop } = useComposer({ onSend });
  return (
    <div className="flex items-center justify-end gap-3 p-2">
      {error ? (
        <p role="alert" className="text-sm text-danger-soft-foreground">
          {labels.sendFailed}
        </p>
      ) : null}
      <Button
        size="sm"
        className="rounded-full"
        isDisabled={!isSending && !canSend}
        onPress={isSending ? stop : send}
      >
        {isSending ? labels.stop : labels.send}
      </Button>
    </div>
  );
}`;

/** A project to run also has a file with a document to start with. */
export const sampleImport = "import { sample } from './sample.ts';";
export const sampleProp = 'defaultValue={sample}';

const chatNames = [
  'type ComposerMessage',
  'useComposer',
  'useEditorMessages',
] as const;

export type BuilderTexts = {
  labels: Record<'document' | 'chat', string>;
  placeholders: Record<'document' | 'chat', string>;
};

const packageTexts: BuilderTexts = {
  labels: { document: 'Document', chat: 'Message' },
  placeholders: { document: 'Write something.', chat: 'Ask anything' },
};

/** What the box is called, and what it says while it is empty. */
export function builderText(
  { kind, placeholder }: PlaygroundConfig,
  { labels, placeholders }: BuilderTexts
) {
  const id = kind === 'chat' ? kind : 'document';
  return { label: labels[id], placeholder: placeholder || placeholders[id] };
}

const quoted = (value: string) =>
  /["{}\\\n<>&]/.test(value) ? `{${JSON.stringify(value)}}` : `"${value}"`;

/** One line when it fits, as a formatter would write it. */
function list(before: string, names: readonly string[], after: string) {
  const line = `${before}${names.join(', ')}${after}`;
  const [open, close] = [before.trimEnd(), after.trimStart()];
  return line.length <= 80
    ? line
    : [open, ...names.map((name) => `  ${name},`), close].join('\n');
}

/** `BlockEditor` with the chosen blocks, as a whole file. */
export function blockEditorCode(
  config: PlaygroundConfig,
  texts = packageTexts,
  hasSample = false
): string {
  const isChat = config.kind === 'chat';
  // A chat starts empty.
  const startsFull = hasSample && !isChat;
  const language = languageExport(config);
  const { label, placeholder } = builderText(config, texts);
  const names = ['BlockEditor', ...config.blocks, ...(isChat ? chatNames : [])];
  const props = [
    `aria-label=${quoted(label)}`,
    'blocks={blocks}',
    `className="${isChat ? chatClasses.frame : 'h-96'}"`,
    isChat ? `contentClassName="${chatClasses.content}"` : null,
    config.toolbar ? null : 'toolbar={false}',
    config.readOnly ? 'readOnly' : null,
    placeholder === packageTexts.placeholders.document
      ? null
      : `placeholder=${quoted(placeholder)}`,
    language ? `messages={${language}}` : null,
    startsFull ? sampleProp : null,
  ].filter((prop) => prop !== null);
  const children = isChat
    ? [
        '    >',
        '      <SendButton onSend={(message) => console.log(message.markdown)} />',
        '    </BlockEditor>',
      ]
    : ['    />'];
  return [
    "'use client';",
    '',
    ...(isChat ? ["import { Button } from '@heroui/react';"] : []),
    list('import { ', names, " } from 'heroui-editor/blocks';"),
    ...(language
      ? [
          `import { ${language} } from 'heroui-editor/locales/${config.locale}';`,
        ]
      : []),
    ...(startsFull ? [sampleImport] : []),
    '',
    list('const blocks = [', config.blocks, '];'),
    '',
    ...(isChat ? [sendButton, ''] : []),
    `export default function ${isChat ? 'ChatInput' : 'MyEditor'}() {`,
    '  return (',
    '    <BlockEditor',
    ...props.map((prop) => `      ${prop}`),
    ...children,
    '  );',
    '}',
    '',
  ].join('\n');
}
