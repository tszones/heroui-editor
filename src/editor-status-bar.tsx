import { useLocale } from '@heroui/react';
import { characterLimit, useDocumentStats } from './document-stats.ts';
import { useFirstMessages } from './first-messages.tsx';
import { formatCount, numberFormat } from './message-format.ts';

/** Live counts for the document. Render it inside a Lexical composer. */
export function EditorStatusBar({ maxLength }: { maxLength?: number } = {}) {
  const { words, characters } = useDocumentStats();
  const { writing } = useFirstMessages();
  const { locale } = useLocale();
  const number = numberFormat(locale);
  const limit = characterLimit(maxLength);
  const over = limit !== undefined && characters > limit;

  return (
    <div className="flex shrink-0 items-center justify-end border-t border-separator bg-surface-secondary/30 px-4 py-1.5 font-mono text-xs text-muted sm:px-5">
      <span className="flex flex-wrap items-center justify-end gap-x-3">
        <span>{formatCount(words, writing.word, writing.words, locale)}</span>
        <span
          className={
            over ? 'font-medium text-danger-soft-foreground' : undefined
          }
        >
          {over && <output>{writing.overLimit} </output>}
          {limit === undefined ? (
            formatCount(
              characters,
              writing.character,
              writing.characters,
              locale
            )
          ) : (
            // Right to left, "13 / 5" would turn into "5 / 13".
            <bdi dir="ltr">
              {`${number.format(characters)} / ${number.format(limit)}`}
            </bdi>
          )}
        </span>
      </span>
    </div>
  );
}
