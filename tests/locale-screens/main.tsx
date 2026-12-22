import { $convertFromMarkdownString } from '@lexical/markdown';
import {
  CommentsPanel,
  type DiffEdit,
  Editor,
  type EditorMessagesOverride,
  EditorMessagesProvider,
  type EditorProps,
  markdownTransformers,
  proposeDiff,
  SuggestionsPanel,
} from 'heroui-editor';
import type { LexicalEditor } from 'lexical';
import { type ComponentType, useState } from 'react';
import { createRoot } from 'react-dom/client';
import picture from '../../site/public/samples/hills.webp?url';
import { plainCode } from '../../site/registry/code-plain.tsx';
import { zebraTable } from '../../site/registry/table-zebra.tsx';
import {
  defaultEditorMessages,
  type EditorMessages,
  resolveEditorMessages,
} from '../../src/editor-messages.tsx';
import { markdown } from './samples.ts';
import '../../site/styles.css';

/** What `screens.mjs` asks for, passed in the query string. */
interface Scene {
  language: string;
  /** Without it the document has a title, a list, a table, an image and code. */
  empty?: boolean;
  markdown?: string;
  /** A file in `site/registry`, shown inside the editor. */
  panel?: string;
  side?: 'comments' | 'suggestions';
  /** Code and tables with a style, which brings their options. */
  styled?: boolean;
  edits?: DiffEdit[];
  /** How every upload ends. They wait when it is missing. */
  upload?: 'fails' | 'finishes';
  props?: Partial<EditorProps>;
}

const scene: Scene = JSON.parse(
  new URLSearchParams(location.search).get('scene') ?? '{"language":"en"}'
);
const languages = import.meta.glob<Record<string, EditorMessagesOverride>>([
  '../../src/locales/*.ts',
  '!**/*-{blocks,image,insert,panels,table,writing}.ts',
]);
const blockStyles = { code: [plainCode], table: [zebraTable] };
const panels = import.meta.glob<Record<string, ComponentType>>(
  '../../site/registry/*.tsx'
);

const upload = (
  _file: File,
  _signal: AbortSignal,
  progress?: (share: number) => void
) =>
  new Promise<string>((finish, fail) => {
    progress?.(0.4);
    if (scene.upload === 'fails') fail(new Error('refused'));
    if (scene.upload === 'finishes') finish(picture);
  });

declare global {
  interface Window {
    /** The labels on this page, English where a language has none. */
    labels: EditorMessages;
    english: EditorMessages;
    editor: LexicalEditor;
  }
}

function App({
  messages,
  Panel,
}: {
  messages?: EditorMessagesOverride;
  Panel?: ComponentType;
}) {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const text = scene.markdown ?? markdown(scene.language, picture);
  return (
    <main className="mx-auto max-w-4xl p-4">
      <Editor
        ariaLabel="Document"
        seed={
          scene.empty
            ? undefined
            : () => $convertFromMarkdownString(text, markdownTransformers)
        }
        messages={messages}
        comments
        commentAuthor="Mina"
        dictation
        equations
        embeds
        emoji
        extendedNodes
        blockHandle
        blockSelection
        contextMenu
        tableHoverActions
        blockStyles={scene.styled ? blockStyles : undefined}
        fullscreen
        headingLinks
        headingLevels={[1, 2, 3, 4, 5, 6]}
        mentions={[
          { id: '1', name: 'Mina' },
          { id: '2', name: 'Noor' },
        ]}
        uploadImage={upload}
        uploadFile={upload}
        {...scene.props}
        onEditorReady={(ready) => {
          window.editor = ready;
          setEditor(ready);
        }}
      >
        {Panel && <Panel />}
      </Editor>
      {editor && (
        <EditorMessagesProvider messages={messages}>
          {scene.edits && (
            <button
              type="button"
              id="propose"
              onClick={() =>
                proposeDiff(editor, {
                  idPrefix: 'screen',
                  edits: scene.edits ?? [],
                })
              }
            >
              +
            </button>
          )}
          {scene.side === 'comments' && (
            <CommentsPanel editor={editor} author="Mina" />
          )}
          {scene.side === 'suggestions' && <SuggestionsPanel editor={editor} />}
        </EditorMessagesProvider>
      )}
    </main>
  );
}

async function start() {
  const { language, panel } = scene;
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  const load = languages[`../../src/locales/${language.toLowerCase()}.ts`];
  const messages = load && Object.values(await load())[0];
  window.english = defaultEditorMessages;
  window.labels = resolveEditorMessages(messages);
  const source = panel
    ? await panels[`../../site/registry/${panel}.tsx`]()
    : {};
  const Panel = Object.values(source).find(({ name }) => /^[A-Z]/.test(name));
  const root = document.getElementById('app');
  if (root) createRoot(root).render(<App messages={messages} Panel={Panel} />);
}
void start();
