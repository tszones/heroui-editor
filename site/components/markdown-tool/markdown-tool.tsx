import { Button } from '@heroui/react';
import { type BlockId, Editor, importMarkdown } from 'heroui-editor';
import type { LexicalEditor } from 'heroui-editor/runtime';
import { Eraser, Upload } from 'lucide-react';
import {
  type DragEvent,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useI18n, useMessages } from '../../i18n/provider.tsx';
import type { CleanOptions } from '../../lib/clean-document.ts';
import {
  type CleanResult,
  cleanHtml,
  cleanMarkdown,
} from '../../lib/clean-markdown.ts';
import {
  clearDocument,
  htmlSourceIn,
  isDocumentFile,
  type OpenProblem,
  openDocumentFile,
  pasteHtml,
} from '../../lib/document-files.ts';
import { type OutputFormat, ResultPanel } from './result-panel.tsx';

/** What Markdown on GitHub can show. */
const blocks: BlockId[] = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'bullet',
  'number',
  'check',
  'quote',
  'code',
  'callout',
  'table',
  'image',
  'divider',
  'equation',
];
const nothing: CleanResult = { text: '', pictures: [] };

/** The editor loads these when they are first used, which may be offline. */
function loadLateParts() {
  Promise.all([
    import('../../../src/writing.tsx'),
    import('../../../src/document-parts.tsx'),
    import('../../../src/panels.tsx'),
    import('../../../src/code-part.ts'),
    import('../../../src/image-editing.tsx'),
    import('../../../src/image-toolbar-default.tsx'),
    import('../../../src/image-lightbox.tsx'),
    import('../../../src/list-numbering-panel.tsx'),
  ]).catch(() => undefined);
}

/** Ctrl+V works at once. A phone would open its keyboard over the page. */
function focusOnDesktop(editor: LexicalEditor) {
  if (!matchMedia('(hover: hover)').matches) return;
  if (document.activeElement !== document.body) return;
  editor.getRootElement()?.focus({ preventScroll: true });
}

function DocumentActions({
  onOpen,
  onClear,
}: {
  onOpen: (file: File | undefined) => void;
  onClear: () => void;
}) {
  const copy = useMessages().markdownTool;
  const picker = useRef<HTMLInputElement>(null);
  return (
    <div className="markdown-tool-actions">
      <Button
        size="sm"
        variant="ghost"
        className="text-muted"
        onPress={() => picker.current?.click()}
      >
        <Upload aria-hidden="true" className="size-3.5" />
        {copy.openFile}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="text-muted"
        onPress={onClear}
      >
        <Eraser aria-hidden="true" className="size-3.5" />
        {copy.clear}
      </Button>
      <input
        ref={picker}
        type="file"
        hidden
        aria-label={copy.openFile}
        accept=".md,.markdown,.txt,.html,.htm"
        onChange={(event) => {
          onOpen(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
    </div>
  );
}

function DocumentPanel({
  editor,
  onReady,
  onChange,
  onProblem,
}: {
  editor: LexicalEditor | null;
  onReady: (editor: LexicalEditor) => void;
  onChange: () => void;
  onProblem: (problem: OpenProblem | null) => void;
}) {
  const { locale, t } = useI18n();
  const copy = t.markdownTool;
  const open = async (file: File | undefined) => {
    if (editor && file) onProblem(await openDocumentFile(editor, file));
  };
  const dropped = (event: DragEvent) =>
    [...event.dataTransfer.files].find(isDocumentFile);
  return (
    <div
      className="markdown-tool-pane"
      onDragOverCapture={(event) => {
        if (event.dataTransfer.types.includes('Files')) event.preventDefault();
      }}
      onDropCapture={(event) => {
        const file = dropped(event);
        if (!file) return;
        // Pictures go on to the editor.
        event.preventDefault();
        event.stopPropagation();
        void open(file);
      }}
    >
      <div className="markdown-tool-head">
        <h2>{copy.document}</h2>
        <DocumentActions
          onOpen={open}
          onClear={() => {
            if (!editor) return;
            clearDocument(editor);
            onProblem(null);
          }}
        />
      </div>
      <Editor
        aria-label={copy.document}
        placeholder={copy.placeholder}
        toolbar="compact"
        blocks={blocks}
        locale={locale}
        className="markdown-tool-editor"
        onEditorReady={(ready) => {
          onReady(ready);
          focusOnDesktop(ready);
          loadLateParts();
        }}
        onChange={onChange}
      />
    </div>
  );
}

export function MarkdownTool() {
  const { t } = useI18n();
  const copy = t.markdownTool;
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [version, setVersion] = useState(0);
  const [format, setFormat] = useState<OutputFormat>('markdown');
  const [options, setOptions] = useState<CleanOptions>({
    headings: 'same',
    tables: 'markdown',
    images: 'keep',
  });
  const [problem, setProblem] = useState<OpenProblem | null>(null);
  const settled = useDeferredValue(version);
  const { result, source } = useMemo(() => {
    // The document lives in the editor. `settled` says that it changed.
    if (!editor || !settled) return { result: nothing, source: null };
    const clean = format === 'html' ? cleanHtml : cleanMarkdown;
    return { result: clean(editor, options), source: htmlSourceIn(editor) };
  }, [editor, settled, format, options]);
  return (
    <div className="markdown-tool">
      <DocumentPanel
        editor={editor}
        onReady={setEditor}
        onChange={() => {
          setVersion((count) => count + 1);
          setProblem(null);
        }}
        onProblem={setProblem}
      />
      <ResultPanel
        result={result}
        format={format}
        options={options}
        onFormat={setFormat}
        onOptions={setOptions}
        onExample={() => editor && importMarkdown(editor, copy.sample)}
      />
      {problem ? (
        <p role="alert" className="markdown-tool-message">
          {copy.problems[problem]}
        </p>
      ) : null}
      {editor && source ? (
        <div className="markdown-tool-message">
          {copy.isHtml}
          <Button
            size="sm"
            variant="secondary"
            onPress={() => pasteHtml(editor, source)}
          >
            {copy.convertHtml}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
