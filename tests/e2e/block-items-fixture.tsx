import {
  Editor,
  exportHtml,
  exportMarkdown,
  importHtml,
  importMarkdown,
} from 'heroui-editor';
import { DocumentReader, renderDocumentHtml } from 'heroui-editor/reader';
import type { LexicalEditor } from 'lexical';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { editorMessagesFor } from '../../site/i18n/editor-messages.ts';
import { buttons } from '../../site/registry/block-buttons.tsx';
import { faq } from '../../site/registry/block-faq.tsx';
import { steps } from '../../site/registry/block-steps.tsx';
import { timeline } from '../../site/registry/block-timeline.tsx';
import '/styles.css';

const extensions = [buttons, steps, timeline, faq];
const query = new URLSearchParams(location.search);
const locale = query.get('locale') ?? 'en';
if (query.get('dark')) document.documentElement.classList.add('dark');
Reflect.set(window, 'tools', {
  exportHtml,
  exportMarkdown,
  importHtml,
  importMarkdown,
  renderDocumentHtml: (state: unknown) =>
    renderDocumentHtml(state, { extensions }),
});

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
