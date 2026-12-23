import {
  DocumentReader,
  documentOutline,
  type ReaderFeatures,
} from 'heroui-editor/reader';
import type { SerializedEditorState } from 'heroui-editor/runtime';

const english = { contents: 'On this page' };

export function Article({
  content,
  outline = content,
  features,
  labels = english,
}: {
  content: SerializedEditorState;
  /** Where the table of contents comes from when the page shifts headings. */
  outline?: SerializedEditorState;
  features?: ReaderFeatures;
  labels?: typeof english;
}) {
  const sections = documentOutline(outline).filter(
    ({ level }) => level === 2 || level === 3
  );
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_12rem]">
      <article className="min-w-0">
        <DocumentReader document={content} {...features} />
      </article>
      {sections.length > 1 ? (
        <nav
          aria-label={labels.contents}
          className="order-first text-sm lg:sticky lg:top-6 lg:order-last lg:self-start"
        >
          <p className="mb-2 font-medium">{labels.contents}</p>
          <ul className="flex flex-col gap-1.5">
            {sections.map(({ id, level, text }) => (
              <li key={id} className={level === 3 ? 'ps-3' : undefined}>
                <a href={`#${id}`} className="text-muted hover:text-foreground">
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
