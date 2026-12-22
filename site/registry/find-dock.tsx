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
  ChevronUp,
  Replace,
  WholeWord,
} from 'lucide-react';

const touch = 'size-11 min-w-11 rounded-full';
const toggle = `${touch} data-[selected=true]:bg-foreground data-[selected=true]:text-background`;

function Tools({ find }: { find: FindState }) {
  const { find: labels } = useEditorMessages();
  return (
    <div className="flex items-center gap-1">
      <ToggleButton
        isIconOnly
        variant="ghost"
        aria-label={labels.matchCase}
        className={toggle}
        isSelected={find.matchCase}
        onChange={find.setMatchCase}
      >
        <CaseSensitive aria-hidden="true" className="size-5" />
      </ToggleButton>
      <ToggleButton
        isIconOnly
        variant="ghost"
        aria-label={labels.wholeWord}
        className={toggle}
        isSelected={find.wholeWord}
        onChange={find.setWholeWord}
      >
        <WholeWord aria-hidden="true" className="size-5" />
      </ToggleButton>
      {find.canReplace ? (
        <ToggleButton
          isIconOnly
          variant="ghost"
          aria-label={labels.toggleReplace}
          className={toggle}
          isSelected={find.isReplacing}
          onChange={find.setReplacing}
        >
          <Replace aria-hidden="true" className="size-5" />
        </ToggleButton>
      ) : null}
      <output
        aria-live="polite"
        className="ms-auto px-2 text-sm text-muted tabular-nums"
      >
        {find.query ? `${find.count ? find.index + 1 : 0} / ${find.count}` : ''}
      </output>
      <Button
        isIconOnly
        variant="tertiary"
        aria-label={labels.previousMatch}
        className={touch}
        isDisabled={!find.count}
        onPress={find.previous}
      >
        <ChevronUp aria-hidden="true" className="size-5" />
      </Button>
      <Button
        isIconOnly
        variant="tertiary"
        aria-label={labels.nextMatch}
        className={touch}
        isDisabled={!find.count}
        onPress={find.next}
      >
        <ChevronDown aria-hidden="true" className="size-5" />
      </Button>
    </div>
  );
}

/** A bar along the bottom, with targets for a thumb. */
export function FindDock() {
  const { find: labels } = useEditorMessages();
  return (
    <FindPanel
      side="bottom"
      className="shrink-0 border-t border-separator bg-surface px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-surface-foreground"
    >
      {(find) => (
        <div className="mx-auto flex max-w-xl flex-col gap-2">
          {find.isReplacing ? (
            <div className="flex items-center gap-1">
              <ReplaceInput
                className="min-w-0 flex-1"
                inputClassName="h-11 w-full rounded-full px-4 text-base"
              />
              <Button
                variant="tertiary"
                className="h-11 rounded-full px-4"
                isDisabled={!find.count}
                onPress={find.replace}
              >
                {labels.replace}
              </Button>
              <Button
                className="h-11 rounded-full px-4"
                isDisabled={!find.count}
                onPress={find.replaceAll}
              >
                {labels.replaceAllShort}
              </Button>
            </div>
          ) : null}
          <div className="flex items-center gap-1">
            <FindInput
              className="min-w-0 flex-1"
              inputClassName="h-11 w-full rounded-full px-4 text-base"
            />
            <Button
              variant="ghost"
              className="h-11 rounded-full px-3"
              onPress={find.close}
            >
              {labels.done}
            </Button>
          </div>
          <Tools find={find} />
        </div>
      )}
    </FindPanel>
  );
}
