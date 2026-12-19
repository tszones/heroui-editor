import { $convertFromMarkdownString } from '@lexical/markdown';
import { Editor, markdownTransformers } from 'heroui-editor';
import { $createParagraphNode, $getRoot } from 'lexical';
import { useMemo } from 'react';
import { useI18n } from '../../i18n/provider.tsx';

function themeDocument(copy: {
  heading: string;
  body: string;
  done: string;
  open: string;
  quote: string;
  field: string;
  note: string;
  token: string;
  action: string;
}) {
  return [
    `## ${copy.heading}`,
    '',
    copy.body,
    '',
    `- [x] ${copy.done}`,
    `- [ ] ${copy.open}`,
    '',
    `> ${copy.quote}`,
    '',
    `| ${copy.field} | ${copy.note} |`,
    '| --- | --- |',
    `| ${copy.token} | ${copy.action} |`,
    '',
    '```tsx',
    `const accent = '${copy.token}';`,
    '```',
    '',
  ].join('\n');
}

export function ThemeEditorPreview() {
  const { locale, t } = useI18n();
  const sample = t.themes.sample;
  const stage = t.themes.stage;
  const markdown = themeDocument({
    heading: sample.heading,
    body: sample.body,
    done: stage.sync,
    open: stage.comments,
    quote: stage.previewB,
    field: sample.field,
    note: sample.secondary,
    token: sample.mono,
    action: sample.primary,
  });
  const seed = useMemo(
    () => () => {
      $convertFromMarkdownString(markdown, markdownTransformers);
      $getRoot().append($createParagraphNode());
    },
    [markdown]
  );
  return (
    <Editor
      ariaLabel={t.themes.scenes.editor}
      blockHandle
      className="themes-editor-preview"
      floatingToolbar
      locale={locale}
      placeholder={sample.placeholder}
      seed={seed}
      statusBar
      toolbar
    />
  );
}
