import { $convertFromMarkdownString } from '@lexical/markdown';
import {
  CommentsPanel,
  Editor,
  type EditorMessagesOverride,
  EditorPanel,
  type EditorProps,
  exportMarkdown,
  markdownTransformers,
  proposeEdits,
  type SuggestedEdit,
  SuggestionsPanel,
} from 'heroui-editor';
import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { EmojiList } from '../../../site/registry/emoji-list.tsx';
import '../../../site/styles.css';

/** What a scene asks for, passed in the query string. */
interface Scene {
  markdown?: string;
  /** A saved document, for what Markdown cannot describe. */
  document?: SerializedEditorState;
  props?: Partial<EditorProps>;
  /** A language the package ships, e.g. `ar`. */
  language?: string;
  theme?: 'dark';
  panel?: 'comments' | 'suggestions' | 'notes' | 'emoji';
  edits?: SuggestedEdit[];
}

declare global {
  interface Window {
    scene: {
      markdown: () => string;
      state: SerializedEditorState | null;
    };
  }
}

const scene: Scene = JSON.parse(
  new URLSearchParams(location.search).get('scene') ?? '{}'
);

const languages = import.meta.glob<Record<string, EditorMessagesOverride>>([
  '../../../src/locales/*.ts',
  '!**/*-{blocks,panels,table,writing}.ts',
]);

async function labels() {
  const file = `../../../src/locales/${scene.language?.toLowerCase()}.ts`;
  const load = languages[file];
  return load && Object.values(await load())[0];
}

window.scene = { markdown: () => '', state: null };

function Panels({ editor }: { editor: LexicalEditor }) {
  const { edits, panel } = scene;
  return (
    <>
      {edits && (
        <button
          type="button"
          onClick={() => proposeEdits(editor, edits, { idPrefix: 'scene' })}
        >
          Suggest edits
        </button>
      )}
      {panel === 'comments' && <CommentsPanel editor={editor} author="Mina" />}
      {panel === 'suggestions' && <SuggestionsPanel editor={editor} />}
    </>
  );
}

function App({ messages }: { messages?: EditorMessagesOverride }) {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const markdown = scene.markdown;
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <Editor
        aria-label="Document"
        className="h-96"
        placeholder="Write something"
        seed={
          markdown === undefined
            ? undefined
            : () => $convertFromMarkdownString(markdown, markdownTransformers)
        }
        messages={messages}
        {...scene.props}
        onChange={(state) => {
          window.scene.state = state;
        }}
        onEditorReady={(ready) => {
          window.scene.markdown = () => exportMarkdown(ready);
          if (scene.document)
            ready.setEditorState(ready.parseEditorState(scene.document));
          setEditor(ready);
        }}
      >
        {scene.panel === 'emoji' && <EmojiList />}
        {scene.panel === 'notes' && (
          <EditorPanel side="end" aria-label="Notes">
            <button type="button">Note</button>
          </EditorPanel>
        )}
      </Editor>
      {editor && <Panels editor={editor} />}
      <div id="source" />
      <textarea
        id="plain"
        aria-label="Plain text"
        rows={3}
        className="border"
      />
    </main>
  );
}

const root = document.getElementById('app');
if (scene.theme === 'dark') document.documentElement.classList.add('dark');
if (root)
  labels().then((messages) =>
    createRoot(root).render(<App messages={messages} />)
  );
