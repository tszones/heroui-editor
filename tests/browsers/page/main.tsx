import { $convertFromMarkdownString } from '@lexical/markdown';
import {
  CommentsPanel,
  type DiffEdit,
  Editor,
  type EditorProps,
  exportMarkdown,
  markdownTransformers,
  proposeDiff,
  SuggestionsPanel,
} from 'heroui-editor';
import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../site/styles.css';

/** What a scene asks for, passed in the query string. */
interface Scene {
  markdown?: string;
  props?: Partial<EditorProps>;
  panel?: 'comments' | 'suggestions';
  edits?: DiffEdit[];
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

window.scene = { markdown: () => '', state: null };

function Panels({ editor }: { editor: LexicalEditor }) {
  const { edits, panel } = scene;
  return (
    <>
      {edits && (
        <button
          type="button"
          onClick={() => proposeDiff(editor, { idPrefix: 'scene', edits })}
        >
          Suggest edits
        </button>
      )}
      {panel === 'comments' && <CommentsPanel editor={editor} author="Mina" />}
      {panel === 'suggestions' && <SuggestionsPanel editor={editor} />}
    </>
  );
}

function App() {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const markdown = scene.markdown;
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <Editor
        ariaLabel="Document"
        className="h-96"
        placeholder="Write something"
        seed={
          markdown === undefined
            ? undefined
            : () => $convertFromMarkdownString(markdown, markdownTransformers)
        }
        {...scene.props}
        onChange={(state) => {
          window.scene.state = state;
        }}
        onEditorReady={(ready) => {
          window.scene.markdown = () => exportMarkdown(ready);
          setEditor(ready);
        }}
      />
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
if (root) createRoot(root).render(<App />);
