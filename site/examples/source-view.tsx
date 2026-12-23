import { Tabs, TextArea } from '@heroui/react';
import { $convertFromMarkdownString } from '@lexical/markdown';
import {
  Editor,
  exportHtmlSource,
  exportMarkdown,
  importHtml,
  importMarkdown,
  markdownTransformers,
} from 'heroui-editor';
import type { LexicalEditor } from 'lexical';
import { useRef, useState } from 'react';
import { useLocale } from 'react-aria-components';

const formats = {
  markdown: { label: 'Markdown', read: exportMarkdown, write: importMarkdown },
  html: { label: 'HTML', read: exportHtmlSource, write: importHtml },
};

type View = 'write' | keyof typeof formats;

const english = `## Launch checklist

- [x] Write the announcement
- [ ] Share the **final** link with the team

| Step | Owner |
| --- | --- |
| Review | Mina |
| Publish | Leo |`;

const chinese = `## 上线清单

- [x] 写好公告
- [ ] 把**最终**链接发给团队

| 步骤 | 负责人 |
| --- | --- |
| 审核 | 小林 |
| 发布 | 小周 |`;

function $seed(draft: string) {
  $convertFromMarkdownString(draft, markdownTransformers);
}

export default function SourceViewExample() {
  const isChinese = useLocale().locale.startsWith('zh');
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [view, setView] = useState<View>('write');
  const [source, setSource] = useState('');
  const applied = useRef('');

  // Only an edit replaces the document, so a look at the source loses nothing.
  const apply = () => {
    if (!editor || view === 'write' || source === applied.current) return;
    formats[view].write(editor, source);
    applied.current = source;
  };
  const show = (next: View) => {
    if (!editor || next === view) return;
    apply();
    if (next !== 'write') {
      applied.current = formats[next].read(editor);
      setSource(applied.current);
    }
    setView(next);
  };

  return (
    <Tabs
      selectedKey={view}
      onSelectionChange={(key) => show(key as View)}
      className="w-full gap-3"
    >
      <Tabs.ListContainer className="w-fit">
        <Tabs.List aria-label={isChinese ? '视图' : 'View'}>
          <Tabs.Tab id="write">
            {isChinese ? '写作' : 'Write'}
            <Tabs.Indicator />
          </Tabs.Tab>
          {Object.entries(formats).map(([id, { label }]) => (
            <Tabs.Tab key={id} id={id}>
              {label}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
      {/* The editor stays mounted, so undo still works after a visit. */}
      <Tabs.Panel id="write" shouldForceMount className="p-0 inert:hidden">
        <Editor
          seed={() => $seed(isChinese ? chinese : english)}
          onEditorReady={setEditor}
          className="h-96"
        />
      </Tabs.Panel>
      {Object.entries(formats).map(([id, { label }]) => (
        <Tabs.Panel key={id} id={id} className="p-0">
          <TextArea
            fullWidth
            aria-label={label}
            value={source}
            spellCheck={false}
            onChange={(event) => setSource(event.target.value)}
            onBlur={apply}
            className="h-96 resize-none font-mono text-sm leading-6"
          />
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
