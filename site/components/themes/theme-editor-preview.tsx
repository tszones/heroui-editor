import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import { useMemo } from 'react';
import { useI18n } from '../../i18n/provider.tsx';

export function ThemeEditorPreview() {
  const { locale, t } = useI18n();
  const text = t.themes.sample.body;
  const seed = useMemo(
    () => () => {
      $getRoot()
        .clear()
        .append($createParagraphNode().append($createTextNode(text)));
    },
    [text]
  );
  return (
    <Editor
      ariaLabel={t.themes.scenes.editor}
      className="themes-editor-preview"
      locale={locale}
      placeholder={t.themes.sample.placeholder}
      seed={seed}
      statusBar
      toolbar
    />
  );
}
