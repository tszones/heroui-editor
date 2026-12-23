import { Editor, exportText } from 'heroui-editor';
import { defineCommand } from 'heroui-editor/extend';
import { wordFiles } from 'heroui-editor/word';
import type { LexicalEditor } from 'lexical';
import { FileJson } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import '/styles.css';

const query = new URLSearchParams(location.search);
const opened: { file: string; notes: string[] }[] = [];
const json = defineCommand({
  id: 'open-json',
  label: 'Saved document',
  icon: FileJson,
  accept: 'application/json',
  run: async ({ files, insertDocument }) =>
    insertDocument(await files[0].text()),
});
const extensions = [
  wordFiles({
    onOpen: ({ notes }, { name }) =>
      opened.push({ file: name, notes: notes.map(({ feature }) => feature) }),
  }),
  json,
];
const tools: { editor?: LexicalEditor } & Record<string, unknown> = {
  opened,
  uploads: [] as string[],
  exportText,
};
Object.assign(window, { tools });

const store = async (file: File) => {
  (tools.uploads as string[]).push(file.name);
  return '/fixture/' + file.name;
};

function Page() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <Editor
        extensions={extensions}
        locale={query.get('lang') === 'zh' ? 'zh-CN' : 'en'}
        onEditorReady={(editor) => Object.assign(window, { editor })}
        readOnly={query.has('readonly')}
        uploadFile={query.has('uploads') ? store : undefined}
        uploadImage={query.has('uploads') ? store : undefined}
      />
    </main>
  );
}

createRoot(document.getElementById('root') as HTMLElement).render(<Page />);
