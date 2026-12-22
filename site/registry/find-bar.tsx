'use client';

import { Button, ToggleButton } from '@heroui/react';
import {
  FindInput,
  FindPanel,
  type FindState,
  ReplaceInput,
  useEditorMessages,
} from 'heroui-editor';
import {
  CaseSensitive,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  WholeWord,
  X,
} from 'lucide-react';

const small = 'size-7 min-w-7 rounded-md';

function Options({ find }: { find: FindState }) {
  const { find: labels } = useEditorMessages();
  const className = `${small} data-[selected=true]:bg-foreground data-[selected=true]:text-background`;
  return (
    <span className="absolute inset-y-0 end-1 flex items-center gap-0.5">
      <ToggleButton
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={labels.matchCase}
        className={className}
        isSelected={find.matchCase}
        onChange={find.setMatchCase}
      >
        <CaseSensitive aria-hidden="true" className="size-4" />
      </ToggleButton>
      <ToggleButton
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={labels.wholeWord}
        className={className}
        isSelected={find.wholeWord}
        onChange={find.setWholeWord}
      >
        <WholeWord aria-hidden="true" className="size-4" />
      </ToggleButton>
    </span>
  );
}

function Count({ find: { query, count, index } }: { find: FindState }) {
  const { find: labels } = useEditorMessages();
  const text = count ? `${index + 1} / ${count}` : labels.noMatches;
  return (
    <output
      aria-live="polite"
      className="min-w-12 px-1 text-center text-xs text-muted tabular-nums"
    >
      {query ? text : null}
    </output>
  );
}

function Steps({ find }: { find: FindState }) {
  const { find: labels } = useEditorMessages();
  return (
    <>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={labels.previousMatch}
        className={small}
        isDisabled={!find.count}
        onPress={find.previous}
      >
        <ChevronUp aria-hidden="true" />
      </Button>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={labels.nextMatch}
        className={small}
        isDisabled={!find.count}
        onPress={find.next}
      >
        <ChevronDown aria-hidden="true" />
      </Button>
    </>
  );
}

function SearchRow({ find }: { find: FindState }) {
  const { find: labels } = useEditorMessages();
  return (
    <div className="flex flex-wrap items-center justify-end gap-0.5">
      {find.canReplace ? (
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={labels.toggleReplace}
          aria-expanded={find.isReplacing}
          className={small}
          onPress={() => find.setReplacing(!find.isReplacing)}
        >
          {find.isReplacing ? (
            <ChevronDown aria-hidden="true" />
          ) : (
            <ChevronRight aria-hidden="true" className="rtl:-scale-x-100" />
          )}
        </Button>
      ) : null}
      <div className="relative min-w-32 flex-1">
        <FindInput inputClassName="h-9 w-full pe-17 text-sm" />
        <Options find={find} />
      </div>
      <Count find={find} />
      <Steps find={find} />
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={labels.close}
        className={small}
        onPress={find.close}
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}

function ReplaceRow({ find }: { find: FindState }) {
  const { find: labels } = useEditorMessages();
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1 ps-7.5">
      <ReplaceInput
        className="min-w-32 flex-1"
        inputClassName="h-9 w-full text-sm"
      />
      <Button
        size="sm"
        variant="tertiary"
        className="h-8 rounded-lg"
        isDisabled={!find.count}
        onPress={find.replace}
      >
        {labels.replace}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="h-8 rounded-lg"
        isDisabled={!find.count}
        onPress={find.replaceAll}
      >
        {labels.replaceAll}
      </Button>
    </div>
  );
}

/** A small box in the corner, over the text. Replace unfolds below. */
export function FindBar() {
  return (
    <FindPanel
      side="float"
      data-editor-overlay=""
      className="absolute end-3 top-3 w-[min(25rem,calc(100%-1.5rem))] rounded-xl border border-separator bg-overlay p-1.5 text-overlay-foreground shadow-overlay"
    >
      {(find) => (
        <>
          <SearchRow find={find} />
          {find.isReplacing ? <ReplaceRow find={find} /> : null}
        </>
      )}
    </FindPanel>
  );
}
