import './styles.ts';
import { Button } from '@heroui/react';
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
import { DocumentReader } from 'heroui-editor/reader';
import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { type ReactNode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { EmojiList } from '../../../site/registry/emoji-list.tsx';
import { loadDocumentParts } from '../../../src/document-parts-store.ts';
import { loadPanels } from '../../../src/panels-on-demand.tsx';
import { loadWriting } from '../../../src/writing-on-demand.tsx';
import { tableDocument, textDocument } from './big-documents.ts';
import { loadBlock, loadPanel } from './registry-parts.tsx';
import { initializeScene, touchHandlers } from './scene-events.ts';

/** What a scene asks for, passed in the query string. */
interface Scene {
  markdown?: string;
  /** Record the original contacts delivered to a React host. */
  watchTouches?: boolean;
  /** A long guide of this many sections, too much for the query string. */
  sections?: number;
  /** A saved document, for what Markdown cannot describe. */
  document?: SerializedEditorState;
  /** A table of this many rows and columns, too large for the query string. */
  table?: [rows: number, columns: number];
  /** The words of such a table as plain paragraphs. */
  text?: [rows: number, columns: number];
  /** Show the document as a page to read, without an editor. */
  reader?: boolean;
  props?: Partial<EditorProps>;
  /** A language the package ships, e.g. `ar`. */
  language?: string;
  theme?: 'dark';
  panel?: 'comments' | 'suggestions' | 'notes' | 'emoji';
  edits?: SuggestedEdit[];
  /** A button that writes the Markdown to the plain text field. */
  exports?: boolean;
  /** The host takes files and pictures. */
  uploads?: boolean;
  /** Show the editor before the parts it loads on demand are there. */
  early?: boolean;
  /** Who scrolls: the editor, the page, or a box around the editor. */
  layout?: 'fixed' | 'page' | 'box' | 'header';
  /** Panels from `site/registry`, by file name. */
  panels?: string[];
  /** Blocks from `site/registry`: `steps` is in `block-steps.tsx`. */
  blocks?: string[];
}

const scene: Scene = JSON.parse(
  new URLSearchParams(location.search).get('scene') ?? '{}'
);

const languages = import.meta.glob<Record<string, EditorMessagesOverride>>([
  '../../../src/locales/*.ts',
  '!**/*-{blocks,emoji,panels,table,writing}.ts',
]);

async function labels() {
  const file = `../../../src/locales/${scene.language?.toLowerCase()}.ts`;
  const load = languages[file];
  return load && Object.values(await load())[0];
}

initializeScene();

const saved =
  (scene.table && tableDocument(scene.table)) ??
  (scene.text && textDocument(scene.text)) ??
  scene.document;

const line = (index: number) =>
  `Paragraph ${index} of the harbor guide. The boats leave early and the market opens behind them, long before the first visitors walk along the pier.`;

/** Every third section says "needle"; some have a table, a picture or a checklist. */
function guide(sections: number): string {
  return Array.from({ length: sections }, (_, index) => {
    const first = index * 5 + 1;
    return [
      `## Section ${index + 1}`,
      line(first),
      line(first + 1) + (index % 3 === 0 ? ' needle' : ''),
      index % 6 === 2
        ? '| Name | Price |\n| --- | --- |\n| Bread | 4 |\n| Fish | 9 |'
        : index % 6 === 4
          ? '![Photo](/photo.png)'
          : line(first + 2),
      index % 7 === 3 ? '- [ ] one task\n- [x] done task' : line(first + 3),
      line(first + 4),
    ].join('\n\n');
  }).join('\n\n');
}

/** What the scene takes from `site/registry`. */
async function registryParts() {
  const panels = await Promise.all((scene.panels ?? []).map(loadPanel));
  const isFind = ({ key }: { key: string | null }) => key?.startsWith('find-');
  return {
    findPanel: panels.find(isFind),
    otherPanels: panels.filter((panel) => !isFind(panel)),
    extensions: await Promise.all((scene.blocks ?? []).map(loadBlock)),
  };
}

/** The ways a host places an editor. */
function Layout({ children }: { children: ReactNode }) {
  const { layout } = scene;
  if (layout === 'box')
    return (
      <div className="h-dvh p-4">
        <div
          data-box=""
          className="mx-auto h-full max-w-3xl overflow-y-auto border border-border p-4"
        >
          {children}
        </div>
      </div>
    );
  return (
    <>
      {layout === 'header' && (
        <header
          data-host-header=""
          className="sticky top-0 z-10 flex h-16 items-center border-b border-border bg-overlay px-4"
        >
          Host
        </header>
      )}
      <main
        className="mx-auto flex max-w-3xl flex-col gap-4 p-4"
        {...(scene.watchTouches && touchHandlers)}
      >
        {children}
      </main>
    </>
  );
}

// An editor in a box of its own has to ignore the bar of the page.
document.documentElement.style.setProperty(
  '--editor-sticky-top',
  scene.layout === 'header' || scene.layout === 'box' ? '4rem' : '0px'
);

function Panels({ editor }: { editor: LexicalEditor }) {
  const { edits, exports, panel } = scene;
  const writeMarkdown = () => {
    const field = document.querySelector<HTMLTextAreaElement>('#plain');
    if (field) field.value = exportMarkdown(editor);
  };
  return (
    <>
      {exports && (
        <Button variant="secondary" onPress={writeMarkdown}>
          Export as Markdown
        </Button>
      )}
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

const uploads: Pick<EditorProps, 'uploadFile' | 'uploadImage'> = {
  uploadFile: async (file) => `/files/${file.name}`,
  uploadImage: async () => '/photo.png',
};

function App({
  messages,
  parts: { findPanel, otherPanels, extensions },
}: {
  messages?: EditorMessagesOverride;
  parts: Awaited<ReturnType<typeof registryParts>>;
}) {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const markdown = scene.sections ? guide(scene.sections) : scene.markdown;
  if (scene.reader)
    return (
      <Layout>
        <DocumentReader document={saved} />
      </Layout>
    );
  return (
    <Layout>
      <Editor
        aria-label="Document"
        className={scene.layout && scene.layout !== 'fixed' ? '' : 'h-96'}
        findPanel={findPanel}
        placeholder="Write something"
        seed={
          markdown === undefined
            ? undefined
            : () => $convertFromMarkdownString(markdown, markdownTransformers)
        }
        messages={messages}
        extensions={extensions}
        {...(scene.uploads ? uploads : {})}
        {...scene.props}
        onChange={(state) => {
          window.scene.state = state;
        }}
        onEditorReady={(ready) => {
          window.scene.markdown = () => exportMarkdown(ready);
          if (saved) ready.setEditorState(ready.parseEditorState(saved));
          setEditor(ready);
        }}
      >
        {scene.panel === 'emoji' && <EmojiList />}
        {scene.panel === 'notes' && (
          <EditorPanel side="end" aria-label="Notes">
            <button type="button">Note</button>
          </EditorPanel>
        )}
        {otherPanels}
      </Editor>
      {editor && <Panels editor={editor} />}
      <div id="source" />
      <textarea
        id="plain"
        aria-label="Plain text"
        rows={3}
        className="border"
      />
    </Layout>
  );
}

async function start() {
  const root = document.getElementById('app');
  if (scene.theme === 'dark') document.documentElement.classList.add('dark');
  const messages = await labels();
  const parts = await registryParts();
  // The scenes start typing at once; a person would be a second behind.
  if (!scene.early)
    await Promise.all([loadWriting(), loadPanels(), loadDocumentParts()]);
  if (root) createRoot(root).render(<App messages={messages} parts={parts} />);
}

// Not awaited here: the parts import this file and would wait for it in turn.
void start();
