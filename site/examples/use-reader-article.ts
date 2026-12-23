import type { SerializedEditorState } from 'heroui-editor/runtime';
import { formatMessage, useI18n, useMessages } from '../i18n/provider.tsx';
import { readerArticleEn } from '../reader/article.en.ts';
import { readerArticleZh } from '../reader/article.zh.ts';

type JsonObject = { [key: string]: unknown };

function demoteHeadings(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(demoteHeadings);
  if (typeof value !== 'object' || value === null) return value;
  const node: JsonObject = Object.fromEntries(
    Object.entries(value).map(([key, child]) => [key, demoteHeadings(child)])
  );
  if (node.type === 'heading' && node.tag === 'h1') node.tag = 'h2';
  return node;
}

/** A document shown inside a page heading uses h2 for its title. */
export function embedArticle(
  article: SerializedEditorState
): SerializedEditorState {
  return demoteHeadings(article) as SerializedEditorState;
}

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
