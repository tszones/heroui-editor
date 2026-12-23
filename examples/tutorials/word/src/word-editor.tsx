import { Button } from '@heroui/react';
import { Editor, exportHtmlSource, exportMarkdown } from 'heroui-editor';
import type { LexicalEditor } from 'heroui-editor/runtime';
import { useState } from 'react';
import type { OpenedFile } from './open-word';
import { saveFile } from './save-file';

export function WordEditor({ file }: { file: OpenedFile }) {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);

  function saveMarkdown() {
    if (editor)
      saveFile(`${file.name}.md`, exportMarkdown(editor), 'text/markdown');
  }

  function saveHtml() {
    if (!editor) return;
    const page = `<!doctype html>
<meta charset="utf-8">
<title>${file.name.replace(/[&<]/g, '')}</title>
${exportHtmlSource(editor)}`;
    saveFile(`${file.name}.html`, page, 'text/html');
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="me-auto text-lg font-medium">{file.name}</h2>
        <Button variant="secondary" onPress={saveMarkdown}>
          Save as Markdown
        </Button>
        <Button variant="secondary" onPress={saveHtml}>
          Save as HTML
        </Button>
      </div>
      <Editor
        aria-label={file.name}
        className="min-h-96"
        defaultValue={file.state}
        onEditorReady={setEditor}
      />
      {file.notes.length > 0 ? (
        <details className="text-sm text-muted">
          <summary>What did not come along ({file.notes.length})</summary>
          <ul className="mt-2 list-disc ps-5">
            {file.notes.map(({ message, value }) => (
              <li key={message + String(value)}>
                {message} {typeof value === 'string' ? `“${value}”` : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
