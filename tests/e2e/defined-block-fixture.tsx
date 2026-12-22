import {
  Editor,
  exportHtml,
  exportMarkdown,
  exportText,
  importHtml,
  importMarkdown,
} from 'heroui-editor';
import { defineBlock, defineCommand } from 'heroui-editor/extend';
import { DocumentReader, renderDocumentHtml } from 'heroui-editor/reader';
import type { LexicalEditor } from 'lexical';
import { NotebookPen } from 'lucide-react';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { editorMessagesFor } from '../../site/i18n/editor-messages.ts';
import { poll } from '../../site/registry/block-poll.tsx';
import { productCard } from '../../site/registry/block-product.tsx';
import { ticket } from '../../site/registry/block-ticket.tsx';
import { today } from '../../site/registry/command-today.tsx';
import { variables } from '../../site/registry/trigger-variables.tsx';
import { event } from './defined-block-event.tsx';
import '/styles.css';

/** Holds blocks, and has parts on every side of them. */
const decision = defineBlock({
  type: 'decision',
  label: { en: 'Decision', 'zh-CN': '决定' },
  icon: NotebookPen,
  content: 'blocks',
  placeholder: 'Write what was decided',
  data: { owner: '', isFinal: false },
  View({ data, update, isEditable, children }) {
    return (
      <section className="rounded-xl border border-separator p-4">
        <header className="mb-2 flex gap-2">
          <strong>Decision</strong>
          <input
            aria-label="Owner"
            readOnly={!isEditable}
            value={data.owner}
            onChange={({ target }) => update({ owner: target.value })}
          />
          {data.isFinal ? <em>final</em> : null}
        </header>
        <div className="border-s-2 ps-3">{children}</div>
        <footer>
          <button
            type="button"
            onClick={() => update({ isFinal: !data.isFinal })}
          >
            Toggle final
          </button>
        </footer>
      </section>
    );
  },
  toText: ({ owner }) => owner && `Decided by ${owner}`,
});

const broken = defineBlock({
  type: 'broken',
  label: 'Broken',
  icon: NotebookPen,
  data: { fails: true },
  View({ data }) {
    if (data.fails) throw new Error('A view that fails');
    return <p>Works again</p>;
  },
  toText: () => 'broken',
});

/** Answers late, like a server, and puts the answer over the selection. */
const shout = defineCommand({
  id: 'shout',
  label: 'Shout',
  icon: NotebookPen,
  places: ['selection'],
  run: async ({ selectedText, insertText }) => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    insertText(`${selectedText}!`);
  },
});
const ask = defineCommand({
  id: 'ask',
  label: 'Ask the team',
  icon: NotebookPen,
  run: ({ insertBlock }) =>
    insertBlock(poll, { options: ['Now', 'Later'], isMultiple: true }),
});

const extensions = [
  ...[poll, productCard, ticket, decision, broken, event],
  ...[today, variables, shout, ask],
];
const query = new URLSearchParams(location.search);
const locale = query.get('locale') ?? 'en';
if (query.get('dark')) document.documentElement.classList.add('dark');
const tools = {
  exportHtml,
  exportMarkdown,
  exportText,
  importHtml,
  importMarkdown,
  renderDocumentHtml: (state: unknown) =>
    renderDocumentHtml(state, { extensions }),
};
declare global {
  interface Window {
    tools: typeof tools;
  }
}
window.tools = tools;

function Page() {
  const [state, setState] = useState<unknown>(null);
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-4">
      <Editor
        blockHandle
        contextMenu
        extensions={extensions}
        locale={locale}
        messages={editorMessagesFor(locale === 'zh-CN' ? 'zh-CN' : 'en')}
        className="min-h-96"
        onChange={setState}
        onEditorReady={(editor: LexicalEditor) => {
          Reflect.set(window, 'editor', editor);
        }}
      />
      <section aria-label="Reader">
        <DocumentReader
          document={state as string}
          extensions={extensions}
          lang={locale}
        />
      </section>
    </main>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Page />);
