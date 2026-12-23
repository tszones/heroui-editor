import {
  Editor,
  exportHtml,
  exportMarkdown,
  importHtml,
  importMarkdown,
} from 'heroui-editor';
import { insertInline } from 'heroui-editor/extend';
import { DocumentReader, renderDocumentHtml } from 'heroui-editor/reader';
import type { LexicalEditor } from 'lexical';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { editorMessagesFor } from '../../site/i18n/editor-messages.ts';
import { date } from '../../site/registry/inline-date.tsx';
import { progress } from '../../site/registry/inline-progress.tsx';
import { rating } from '../../site/registry/inline-rating.tsx';
import { status } from '../../site/registry/inline-status.tsx';
import '/styles.css';

const extensions = [status, date, progress, rating];
const query = new URLSearchParams(location.search);
const locale = query.get('locale') ?? 'en';
const mentions = [{ id: 'lin', name: '小林' }];
if (query.get('dark')) document.documentElement.classList.add('dark');
Reflect.set(window, 'tools', {
  exportHtml,
  exportMarkdown,
  importHtml,
  importMarkdown,
  insert: (type: string, data: object) => {
    const found = extensions.find((entry) => entry.type === type);
    const editor = Reflect.get(window, 'editor');
    return found && insertInline<object>(editor, found, data);
  },
  renderDocumentHtml: (state: unknown) =>
    renderDocumentHtml(state, { extensions }),
});

function Page() {
  const [state, setState] = useState<unknown>(null);
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-4">
      <Editor
        blockHandle
        extensions={extensions}
        mentions={mentions}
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
      <section aria-label="Plain reader">
        <DocumentReader document={state as string} lang={locale} />
      </section>
    </main>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Page />);
