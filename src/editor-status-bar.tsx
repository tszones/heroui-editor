import { characterLimit, useDocumentStats } from './document-stats.ts';
import { useEditorMessages } from './editor-messages.tsx';

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Live counts for the document. Render it inside a Lexical composer. */
export function EditorStatusBar({ maxLength }: { maxLength?: number } = {}) {
  const { words, characters } = useDocumentStats();
  const { writing } = useEditorMessages();
  const limit = characterLimit(maxLength);
  const over = limit !== undefined && characters > limit;

  return (
    <div className="flex shrink-0 items-center justify-end border-t border-separator bg-surface-secondary/30 px-4 py-1.5 font-mono text-xs text-muted sm:px-5">
      <span className="flex flex-wrap items-center justify-end gap-x-3">
        <span>{pluralize(words, writing.word, writing.words)}</span>
        <span className={over ? 'font-medium text-danger' : undefined}>
          {over && <output>{writing.overLimit} </output>}
          {limit === undefined
            ? pluralize(characters, writing.character, writing.characters)
            : `${characters} / ${limit}`}
        </span>
      </span>
    </div>
  );
}
