import { type LexicalEditor, UNDO_COMMAND } from 'lexical';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  $insertMention,
  BlockEditor,
  type ComposerMessage,
  type ComposerOptions,
  codeBlocks,
  lists,
  useAttachments,
  useComposer,
} from '../src/block-editor-entry.ts';
import {
  CommandMenu,
  MentionMenu,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
} from '../src/composition.ts';
import { defineTrigger } from '../src/extend.ts';
import { TriggerMenus } from '../src/trigger-menus.tsx';

type Reply = { resolve: () => void; reject: (reason: Error) => void };

interface Fixture {
  editor?: LexicalEditor;
  sent: (Omit<ComposerMessage, 'attachments'> & { files: string[] })[];
  aborted: number;
  /** Set to hold `onSend` until the test settles it. */
  hold: boolean;
  replies: Reply[];
  uploads: Record<string, Reply>;
  set: (options: Partial<ComposerOptions>) => void;
  undo: () => void;
  mention: (id: string, name: string) => void;
  /** Commands that ran, by name. */
  ran: string[];
}

const fixture: Fixture = {
  sent: [],
  aborted: 0,
  hold: false,
  replies: [],
  uploads: {},
  ran: [],
  set: () => {},
  undo: () => fixture.editor?.dispatchCommand(UNDO_COMMAND, undefined),
  mention: (id, name) =>
    fixture.editor?.update(() => $insertMention({ id, name }), {
      discrete: true,
    }),
};
Object.assign(window, { fixture });

function onSend(
  { attachments, ...message }: ComposerMessage,
  signal: AbortSignal
) {
  fixture.sent.push({ ...message, files: attachments.map((a) => a.name) });
  signal.addEventListener('abort', () => {
    fixture.aborted += 1;
  });
  if (!fixture.hold) return;
  return new Promise<void>((resolve, reject) => {
    fixture.replies.push({ resolve, reject });
    signal.addEventListener('abort', () => reject(new Error('aborted')));
  });
}

function Actions(options: ComposerOptions) {
  const composer = useComposer(options);
  return (
    <div>
      <button
        type="button"
        disabled={!composer.canSend}
        onClick={composer.send}
      >
        Send
      </button>
      <button type="button" onClick={composer.stop}>
        Stop
      </button>
      <output data-state>
        {JSON.stringify({
          canSend: composer.canSend,
          isBlank: composer.isBlank,
          isSending: composer.isSending,
          error: composer.error instanceof Error && composer.error.message,
        })}
      </output>
    </div>
  );
}

const blocks = [lists, codeBlocks];
const triggers = [
  defineTrigger({
    trigger: '#',
    label: 'Topics',
    items: () => ['tea', 'milk'].map((title) => ({ title, run() {} })),
  }),
];
const people = [
  { id: 'aiko', name: '爱子' },
  { id: 'leo', name: 'Leo' },
];
const commands = [
  { id: 'sum', name: 'summarize', text: 'Summarize this: ' },
  { id: 'clear', name: 'clear', onSelect: () => fixture.ran.push('clear') },
];

function List({ items }: { items: readonly { id: string; name: string }[] }) {
  return (
    <TriggerMenuPopover>
      <TriggerMenuList>
        {items.map((item) => (
          <TriggerMenuOption key={item.id} item={item}>
            {item.name}
          </TriggerMenuOption>
        ))}
      </TriggerMenuList>
    </TriggerMenuPopover>
  );
}

function Menus() {
  return (
    <>
      <MentionMenu
        search={(query) => people.filter(({ name }) => name.includes(query))}
      >
        {({ items }) => <List items={items} />}
      </MentionMenu>
      <CommandMenu commands={commands}>
        {({ items }) => <List items={items} />}
      </CommandMenu>
      <TriggerMenus triggers={triggers} />
    </>
  );
}

function App() {
  const [options, setOptions] = useState<Partial<ComposerOptions>>({});
  const attachments = useAttachments({
    accept: 'image/*,.txt',
    maxSize: 1000,
    upload: (file) =>
      new Promise((resolve, reject) => {
        fixture.uploads[file.name] = {
          resolve: () => resolve(`https://files.test/${file.name}`),
          reject,
        };
      }),
  });
  return (
    <BlockEditor
      aria-label="Message"
      blocks={blocks}
      toolbar={false}
      onEditorReady={(editor) => {
        fixture.editor = editor;
        fixture.set = (next) => setOptions((now) => ({ ...now, ...next }));
      }}
    >
      <ul>
        {attachments.items.map(({ id, name, status, problem, url }) => (
          <li key={id}>{[name, status, problem, url].join(' ')}</li>
        ))}
      </ul>
      <Actions onSend={onSend} {...options} attachments={attachments} />
      <Menus />
    </BlockEditor>
  );
}

const container = document.getElementById('root');
if (container) createRoot(container).render(<App />);
