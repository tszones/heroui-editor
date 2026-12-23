import {
  Editor,
  exportHtml,
  exportMarkdown,
  importHtml,
  importMarkdown,
} from 'heroui-editor';
import { DocumentReader } from 'heroui-editor/reader';
import type { LexicalEditor } from 'lexical';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { editorMessagesFor } from '../../site/i18n/editor-messages.ts';
import { contents } from '../../site/registry/block-contents.tsx';
import { LinkPicker } from '../../site/registry/link-picker.tsx';
import '/styles.css';

const extensions = [contents];
const query = new URLSearchParams(location.search);
const locale = query.get('locale') ?? 'en';
if (query.get('dark')) document.documentElement.classList.add('dark');
if (query.get('rtl')) document.documentElement.dir = 'rtl';
Reflect.set(window, 'tools', {
  exportHtml,
  exportMarkdown,
  importHtml,
  importMarkdown,
});

/** `?read=1` shows the reader alone, `?picker=1` the panel for links. */
function Page() {
  const [state, setState] = useState<unknown>(null);
  const isRead = query.has('read');
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-4">
      <div hidden={isRead}>
        <Editor
          blockHandle
          extensions={extensions}
          locale={locale}
          messages={editorMessagesFor(locale === 'zh-CN' ? 'zh-CN' : 'en')}
          onChange={setState}
          readOnly={query.has('locked')}
          onEditorReady={(editor: LexicalEditor) => {
            Reflect.set(window, 'editor', editor);
          }}
        >
          {query.has('picker') ? <LinkPicker search={() => []} /> : null}
        </Editor>
      </div>
      {isRead ? (
        <DocumentReader
          document={state as string}
          extensions={extensions}
          lang={locale}
        />
      ) : null}
    </main>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Page />);
