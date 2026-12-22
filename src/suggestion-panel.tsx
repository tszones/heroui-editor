import { Button, useLocale } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import { cn } from './cn.ts';
import { warnOld } from './deprecation.ts';
import { type EditorMessages, useEditorMessages } from './editor-messages.tsx';
import { formatCount } from './message-format.ts';
import {
  acceptAllSuggestions,
  acceptSuggestion,
  rejectAllSuggestions,
  rejectSuggestion,
} from './suggestion-resolve.ts';
import type { SuggestionSummary } from './suggestion-types.ts';
import {
  type EditorInstanceOptions,
  useEditorInstance,
} from './use-editor-instance.ts';
import { usePendingSuggestions } from './use-pending-suggestions.ts';

function changeLabel(
  item: SuggestionSummary,
  labels: EditorMessages['suggestions'],
  { blocks, writing }: EditorMessages
): string {
  if (item.scope !== 'block' || item.change === 'delete')
    return labels[item.change];
  const name = item.blockType && blocks[item.blockType];
  return `${labels[item.change]}: ${name ?? writing.anyBlock}`;
}

function SuggestionPreview({
  item,
  labels,
}: {
  item: SuggestionSummary;
  labels: EditorMessages['suggestions'];
}) {
  return (
    <div className="flex flex-col items-start gap-1 text-sm">
      {item.oldText ? (
        <del className="block rounded-sm bg-danger/8 px-1.5 py-0.5 text-muted line-through decoration-danger/60 wrap-anywhere">
          <span className="sr-only">{labels.old}: </span>
          {item.oldText}
        </del>
      ) : null}
      {item.newText ? (
        <ins className="block rounded-sm bg-success/10 px-1.5 py-0.5 text-foreground underline decoration-success/60 decoration-1 underline-offset-2 wrap-anywhere">
          <span className="sr-only">{labels.next}: </span>
          {item.newText}
        </ins>
      ) : null}
    </div>
  );
}

function SuggestionItem({
  item,
  editor,
  labels,
}: {
  item: SuggestionSummary;
  editor: LexicalEditor;
  labels: EditorMessages['suggestions'];
}) {
  const label = changeLabel(item, labels, useEditorMessages());
  return (
    <li
      data-suggestion-id={item.id}
      className="flex flex-col gap-1.5 border-t border-separator pt-3 first:border-t-0 first:pt-0"
    >
      <span className="text-xs font-medium text-muted">{label}</span>
      <SuggestionPreview item={item} labels={labels} />
      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="ghost"
          className="h-7 min-w-0 rounded-md px-2 text-xs font-medium text-foreground"
          data-suggestion-action="accept"
          aria-label={`${labels.accept} ${label}`}
          onPress={() => acceptSuggestion(editor, item.id)}
        >
          {labels.accept}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 min-w-0 rounded-md px-2 text-xs text-muted"
          data-suggestion-action="reject"
          aria-label={`${labels.reject} ${label}`}
          onPress={() => rejectSuggestion(editor, item.id)}
        >
          {labels.reject}
        </Button>
      </div>
    </li>
  );
}

export interface SuggestionsPanelProps extends EditorInstanceOptions {
  className?: string;
  /** Wording of this panel. Defaults to the editor's `messages`. */
  messages?: Partial<EditorMessages['suggestions']>;
  /** @deprecated Use `messages`. */
  labels?: Partial<EditorMessages['suggestions']>;
}

/** Suggestions nobody has decided on yet, with buttons for one and for all. */
export function SuggestionsPanel({
  editor: given,
  labels: oldMessages,
  messages = oldMessages,
  className,
}: SuggestionsPanelProps) {
  if (oldMessages) warnOld('SuggestionsPanel `labels`', '`messages`');
  const editor = useEditorInstance('SuggestionsPanel', { editor: given });
  const labels = { ...useEditorMessages().suggestions, ...messages };
  const pending = usePendingSuggestions({ editor });
  const { locale } = useLocale();
  return (
    <aside
      aria-label={labels.panelTitle}
      data-suggestion-panel
      data-pending-count={pending.length}
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-lg border border-separator bg-surface p-3 text-foreground',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{labels.panelTitle}</h2>
        <span className="text-xs text-muted tabular-nums">
          {formatCount(pending.length, labels.pending, labels.pending, locale)}
        </span>
      </div>
      {pending.length === 0 ? (
        <p className="text-xs text-muted">{labels.empty}</p>
      ) : (
        <>
          <ul className="flex min-w-0 flex-col gap-3">
            {pending.map((item) => (
              <SuggestionItem
                key={item.id}
                item={item}
                editor={editor}
                labels={labels}
              />
            ))}
          </ul>
          <div className="flex items-center gap-1 border-t border-separator pt-2">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 rounded-md px-2 text-xs font-medium text-foreground"
              data-suggestion-action="accept-all"
              aria-label={labels.acceptAll}
              onPress={() => acceptAllSuggestions(editor)}
            >
              {labels.acceptAll}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 rounded-md px-2 text-xs text-muted"
              data-suggestion-action="reject-all"
              aria-label={labels.rejectAll}
              onPress={() => rejectAllSuggestions(editor)}
            >
              {labels.rejectAll}
            </Button>
          </div>
        </>
      )}
    </aside>
  );
}
