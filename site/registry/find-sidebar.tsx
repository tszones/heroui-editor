'use client';

import { Button, ToggleButton } from '@heroui/react';
import {
  FindInput,
  FindPanel,
  type FindState,
  ReplaceInput,
  useEditorMessages,
  useMessageFormat,
} from 'heroui-editor';
import { X } from 'lucide-react';

const LIMIT = 100;

/** Every match with its sentence, under the heading it belongs to. */
function Results({ find }: { find: FindState }) {
  const format = useMessageFormat();
  const { find: labels } = useEditorMessages();
  const results = find.results(LIMIT);
  if (find.query && !find.count)
    return <p className="px-4 py-3 text-sm text-muted">{labels.noMatches}</p>;
  return (
    <ul
      aria-label={labels.results}
      className="min-h-0 flex-1 overflow-y-auto px-2 pb-2 [scrollbar-width:thin]"
    >
      {results.map((result, position) => (
        <li key={result.index}>
          {result.section &&
          result.section !== results[position - 1]?.section ? (
            <p className="truncate px-2 pt-3 pb-1 text-xs font-medium text-muted">
              {result.section}
            </p>
          ) : null}
          <button
            type="button"
            aria-current={result.index === find.index}
            className="w-full cursor-pointer rounded-lg px-2 py-1.5 text-start text-sm leading-5 outline-none hover:bg-default focus-visible:ring-2 focus-visible:ring-focus aria-current:bg-default"
            onClick={() => find.goTo(result.index)}
          >
            <span className="line-clamp-2 wrap-anywhere">
              {result.before}
              <mark className="rounded-sm bg-warning/35 text-foreground">
                {result.match}
              </mark>
              {result.after}
            </span>
          </button>
        </li>
      ))}
      {find.count > LIMIT ? (
        <li className="px-2 py-2 text-xs text-muted">
          {format(labels.moreMatches, { count: find.count - LIMIT })}
        </li>
      ) : null}
    </ul>
  );
}

function ReplaceBox({ find }: { find: FindState }) {
  const { find: labels } = useEditorMessages();
  return (
    <div
      className={`flex flex-col gap-2 border-t border-separator p-3 ${find.isReplacing ? '' : '@max-xl/editor:hidden'}`}
    >
      <ReplaceInput inputClassName="w-full" />
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="tertiary"
          className="flex-1"
          isDisabled={!find.count}
          onPress={find.replace}
        >
          {labels.replace}
        </Button>
        <Button
          size="sm"
          className="flex-1"
          isDisabled={!find.count}
          onPress={find.replaceAll}
        >
          {labels.replaceAll}
        </Button>
      </div>
    </div>
  );
}

/** A column with every match. On a phone it takes the lower half. */
export function FindSidebar() {
  const { find: labels } = useEditorMessages();
  return (
    <FindPanel
      side="end"
      className="sticky top-(--editor-view-top) max-h-(--editor-view-height) w-72 shrink-0 border-s border-separator bg-surface text-surface-foreground @max-xl/editor:top-auto @max-xl/editor:bottom-(--editor-view-bottom) @max-xl/editor:z-30 @max-xl/editor:-ms-[100%] @max-xl/editor:h-[calc(var(--editor-view-height)*0.6)] @max-xl/editor:w-full @max-xl/editor:self-end @max-xl/editor:border-s-0 @max-xl/editor:border-t"
    >
      {(find) => (
        // Out of the flow, so a long list never makes the editor taller.
        <div className="absolute inset-0 flex flex-col">
          <div className="flex flex-col gap-2 p-3 pb-2">
            <div className="flex items-center gap-1">
              <FindInput className="min-w-0 flex-1" inputClassName="w-full" />
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label={labels.close}
                onPress={find.close}
              >
                <X aria-hidden="true" />
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <ToggleButton
                size="sm"
                className="h-7 rounded-full px-2.5 text-xs data-[selected=true]:bg-foreground data-[selected=true]:text-background"
                isSelected={find.matchCase}
                onChange={find.setMatchCase}
              >
                {labels.matchCase}
              </ToggleButton>
              <ToggleButton
                size="sm"
                className="h-7 rounded-full px-2.5 text-xs data-[selected=true]:bg-foreground data-[selected=true]:text-background"
                isSelected={find.wholeWord}
                onChange={find.setWholeWord}
              >
                {labels.wholeWord}
              </ToggleButton>
              {find.canReplace ? (
                <ToggleButton
                  size="sm"
                  className="h-7 rounded-full px-2.5 text-xs data-[selected=true]:bg-foreground data-[selected=true]:text-background @xl/editor:hidden"
                  isSelected={find.isReplacing}
                  onChange={find.setReplacing}
                >
                  {labels.replace}
                </ToggleButton>
              ) : null}
              <output
                aria-live="off"
                className="ms-auto text-xs text-muted tabular-nums"
              >
                {find.count || null}
              </output>
            </div>
          </div>
          <Results find={find} />
          {find.canReplace ? <ReplaceBox find={find} /> : null}
        </div>
      )}
    </FindPanel>
  );
}
