import { loadReaderFeatures, type ReaderFeatures } from 'heroui-editor/reader';
import { Suspense, use, useMemo } from 'react';
import { Article } from '../../examples/recipes/components/article.tsx';
import { describeDocument } from '../../examples/recipes/lib/describe-document.ts';
import {
  embedArticle,
  useReaderArticle,
} from '../examples/use-reader-article.ts';
import { useMessages } from '../i18n/provider.tsx';

type ArticleProps = Parameters<typeof Article>[0];

function FullArticle({
  loading,
  ...props
}: ArticleProps & { loading: Promise<ReaderFeatures> }) {
  return <Article {...props} features={use(loading)} />;
}

export default function PublishDemo() {
  const { publish } = useMessages().recipeDemo;
  const { article } = useReaderArticle();
  const embedded = useMemo(() => embedArticle(article), [article]);
  const loading = useMemo(() => loadReaderFeatures(embedded), [embedded]);
  const { title, description } = describeDocument(article);
  const props = {
    content: embedded,
    outline: article,
    labels: publish.article,
  };
  return (
    <div className="flex flex-col gap-5">
      <div className="h-[32rem] overflow-y-auto overscroll-contain rounded-xl border border-border bg-background p-5">
        <Suspense fallback={<Article {...props} />}>
          <FullArticle {...props} loading={loading} />
        </Suspense>
      </div>
      <section
        aria-label={publish.shared}
        className="max-w-md rounded-xl border border-border bg-surface p-4"
      >
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </section>
    </div>
  );
}
