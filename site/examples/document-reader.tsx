import { useEditorMessages } from 'heroui-editor';
import {
  DocumentReader,
  documentOutline,
  documentStats,
  loadReaderFeatures,
  type ReaderFeatures,
  type ReaderOptions,
} from 'heroui-editor/reader';
import { ImageLightbox } from 'heroui-editor/reader/lightbox';
import type { SerializedEditorState } from 'heroui-editor/runtime';
import { Suspense, use, useMemo } from 'react';

import { embedArticle, useReaderArticle } from './use-reader-article.ts';

function FullReader({
  features,
  ...props
}: ReaderOptions & {
  document: SerializedEditorState;
  features: Promise<ReaderFeatures>;
}) {
  return <DocumentReader {...props} {...use(features)} />;
}

export default function DocumentReaderExample() {
  const { article, contents, statsLabel } = useReaderArticle();
  const messages = useEditorMessages();
  const embedded = useMemo(() => embedArticle(article), [article]);
  // KaTeX and Mermaid load only because this article uses them.
  const features = useMemo(() => loadReaderFeatures(embedded), [embedded]);
  const { words, minutes } = documentStats(article);
  const options = {
    document: embedded,
    messages,
    idPrefix: 'article-',
    lightbox: ImageLightbox,
  };

  return (
    <div className="h-[36rem] overflow-y-auto overscroll-contain rounded-xl border border-separator bg-background">
      <div className="mx-auto max-w-[42rem] px-5 py-8">
        <p className="mb-6 text-sm text-muted">{statsLabel(words, minutes)}</p>
        <nav aria-label={contents} className="mb-8">
          <ul className="flex flex-col gap-1 text-sm">
            {documentOutline(article, { idPrefix: 'article-' })
              .filter(({ level }) => level === 2)
              .map(({ id, text }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="text-(--accent-text) hover:underline"
                  >
                    {text}
                  </a>
                </li>
              ))}
          </ul>
        </nav>
        <Suspense fallback={<DocumentReader {...options} />}>
          <FullReader {...options} features={features} />
        </Suspense>
      </div>
    </div>
  );
}
