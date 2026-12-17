import { Button, Dropdown, Label } from '@heroui/react';
import { $convertFromMarkdownString } from '@lexical/markdown';
import {
  Editor,
  exportHtml,
  exportMarkdown,
  exportText,
  markdownTransformers,
  proposeDiff,
  SuggestionsPanel,
} from 'heroui-editor';
import { type LexicalEditor, REDO_COMMAND, UNDO_COMMAND } from 'lexical';
import { ChevronDown, Redo2, Undo2 } from 'lucide-react';
import { useRef, useState } from 'react';

type ExportKind = 'markdown' | 'text' | 'html';

function $seed() {
  $convertFromMarkdownString(
    [
      '## Launch notes',
      '',
      'The draft is ready for review.',
      '',
      '- Draft the changelog',
      '- Share the draft',
      '',
      'Publish on Friday.',
    ].join('\n'),
    markdownTransformers
  );
}

function suggestEdits(editor: LexicalEditor, run: number) {
  proposeDiff(editor, {
    idPrefix: `ai-${run}`,
    edits: [
      { type: 'replace', targetText: 'draft', text: 'final copy' },
      { type: 'delete', targetText: ' for review' },
      {
        type: 'replaceBlock',
        targetText: 'Publish on Friday.',
        text: 'Publish on Friday',
        blockType: 'h3',
      },
      {
        type: 'insertBlock',
        afterText: 'Share the draft',
        text: 'Announce the release',
        blockType: 'bullet',
      },
      {
        type: 'replace',
        targetText: 'Share the draft',
        text: 'Share the final copy',
      },
    ],
  });
}

function ExportMenu({
  editor,
  onExport,
}: {
  editor: LexicalEditor | null;
  onExport: (kind: ExportKind) => void;
}) {
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        className="ms-auto h-8 gap-1 rounded-lg px-2.5 text-muted"
        data-demo-action="export-menu"
        isDisabled={!editor}
      >
        Export
        <ChevronDown aria-hidden="true" className="size-3.5" />
      </Button>
      <Dropdown.Popover>
        <Dropdown.Menu
          aria-label="Export final document"
          onAction={(key) => {
            if (key === 'markdown' || key === 'text' || key === 'html') {
              onExport(key);
            }
          }}
        >
          <Dropdown.Item id="markdown" textValue="Markdown">
            <Label>Markdown</Label>
          </Dropdown.Item>
          <Dropdown.Item id="text" textValue="Plain text">
            <Label>Plain text</Label>
          </Dropdown.Item>
          <Dropdown.Item id="html" textValue="HTML">
            <Label>HTML</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

function DemoActions({
  editor,
  onSuggest,
  onExport,
}: {
  editor: LexicalEditor | null;
  onSuggest: () => void;
  onExport: (kind: ExportKind) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button
        size="sm"
        className="h-8 rounded-lg px-3"
        data-demo-action="suggest"
        isDisabled={!editor}
        onPress={onSuggest}
      >
        Suggest edits
      </Button>
      <span aria-hidden="true" className="mx-1 h-4 w-px bg-separator" />
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        className="size-8 min-w-8 rounded-lg text-muted"
        aria-label="Undo"
        data-demo-action="undo"
        isDisabled={!editor}
        onPress={() => editor?.dispatchCommand(UNDO_COMMAND, undefined)}
      >
        <Undo2 aria-hidden="true" className="size-4" />
      </Button>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        className="size-8 min-w-8 rounded-lg text-muted"
        aria-label="Redo"
        data-demo-action="redo"
        isDisabled={!editor}
        onPress={() => editor?.dispatchCommand(REDO_COMMAND, undefined)}
      >
        <Redo2 aria-hidden="true" className="size-4" />
      </Button>
      <ExportMenu editor={editor} onExport={onExport} />
    </div>
  );
}

export default function AiDiffExample() {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [output, setOutput] = useState('');
  const run = useRef(0);
  const suggest = () => {
    if (!editor) return;
    run.current += 1;
    suggestEdits(editor, run.current);
  };
  const showExport = (kind: ExportKind) => {
    if (!editor) return;
    setOutput(
      kind === 'markdown'
        ? exportMarkdown(editor)
        : kind === 'html'
          ? exportHtml(editor)
          : exportText(editor)
    );
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Editor
          seed={$seed}
          onEditorReady={setEditor}
          ariaLabel="Document with AI suggestions"
          className="h-[28rem] min-w-0"
        />
        {editor ? (
          <SuggestionsPanel
            editor={editor}
            className="min-w-0 lg:max-h-[28rem] lg:overflow-y-auto"
          />
        ) : (
          <div className="min-h-24 rounded-lg border border-dashed border-separator" />
        )}
      </div>
      <DemoActions editor={editor} onSuggest={suggest} onExport={showExport} />
      <section aria-label="Final export" className="min-w-0">
        <pre
          data-testid="diff-export"
          className={`max-h-48 overflow-auto rounded-lg border border-separator bg-surface-secondary/40 px-3 py-2 font-mono text-xs leading-5 whitespace-pre-wrap ${
            output ? '' : 'text-muted'
          }`}
        >
          {output || 'Export to preview the accepted document.'}
        </pre>
      </section>
    </div>
  );
}
