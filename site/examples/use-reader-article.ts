import type { SerializedEditorState } from 'heroui-editor/runtime';
import { formatMessage, useI18n, useMessages } from '../i18n/provider.tsx';
import { readerArticleEn } from '../reader/article.en.ts';
import { readerArticleZh } from '../reader/article.zh.ts';

/** The saved document an app would load from its database, and its own copy. */
export function useReaderArticle(): {
  article: SerializedEditorState;
  contents: string;
  statsLabel: (words: number, minutes: number) => string;
} {
  const { locale } = useI18n();
  const copy = useMessages().exampleActions.reader;
  return {
    article: locale === 'zh-CN' ? readerArticleZh : readerArticleEn,
    contents: copy.contents,
    statsLabel: (words, minutes) =>
      formatMessage(copy.stats, { words, minutes }),
  };
}
