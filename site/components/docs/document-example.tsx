/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Editor, exportHtml, exportMarkdown } from 'heroui-editor';
import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { useState } from 'react';
import { compactSeed } from '../../document-seeds.ts';
import { CodeBlock } from '../code-block.tsx';
import { CodeTabs } from './code-tabs.tsx';

type Format = 'json' | 'markdown' | 'html';
const formats: { id: Format; label: string }[] = [
  { id: 'json', label: 'JSON' },
  { id: 'markdown', label: 'Markdown' },
  { id: 'html', label: 'HTML' },
];

export function DocumentExample({ format = 'json' }: { format?: Format }) {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [state, setState] = useState<SerializedEditorState | null>(null);
  const output = {
    json: state ? JSON.stringify(state, null, 2) : '',
    markdown: editor ? exportMarkdown(editor) : '',
    html: editor ? exportHtml(editor) : '',
  };
  return (
    <div
      className="not-prose docs-example docs-document-example my-6"
      data-document-example=""
    >
      <div className="docs-example-stage">
        <div className="docs-example-demo">
          <Editor
            seed={compactSeed}
            className="h-[240px]"
            statusBar
            onEditorReady={setEditor}
            onChange={setState}
          />
        </div>
      </div>
      <CodeTabs
        label="Document output format"
        defaultTab={format}
        tabs={formats.map((item) => ({
          ...item,
          content: (
            <CodeBlock>
              <code>{output[item.id]}</code>
            </CodeBlock>
          ),
        }))}
      />
    </div>
  );
}
