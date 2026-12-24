import { Button } from '@heroui/react';
import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { type FirstMessages, useFirstMessages } from './first-messages.tsx';
import { useLatest } from './use-latest.ts';

/** Picks what the part is called, so a notice can say what did not open. */
export type PartName = (messages: FirstMessages) => string;

interface Failure {
  name?: string;
  retry: () => void;
  close: () => void;
}

/** One notice speaks for all parts: they fail together, at the same spot. */
let failures: readonly Failure[] = [];
const watchers = new Set<() => void>();
const setFailures = (next: readonly Failure[]) => {
  failures = next;
  for (const watcher of watchers) watcher();
};
const watch = (watcher: () => void) => {
  watchers.add(watcher);
  return () => {
    watchers.delete(watcher);
  };
};
const readFailures = () => failures;

/** What somebody has just asked for comes first. */
function namesOf(all: readonly Failure[]) {
  const names = [...all].reverse().flatMap((failure) => failure.name || []);
  const [...unique] = new Set(names);
  return unique.length > 3 ? [...unique.slice(0, 3), '…'] : unique;
}

export const noticeBox =
  'fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit max-w-[min(32rem,calc(100vw-2rem))] flex-wrap items-center gap-2 rounded-xl border border-separator bg-overlay px-3 py-2 text-sm text-overlay-foreground shadow-overlay';

function FailureNotice({ all }: { all: readonly Failure[] }) {
  const { commands } = useFirstMessages();
  const from = useRef<Element | null>(null);
  /** The notice goes away with its buttons, so the focus returns first. */
  const press = (run: (failure: Failure) => void) => () => {
    if (from.current instanceof HTMLElement)
      from.current.focus({ preventScroll: true });
    for (const failure of all) run(failure);
  };
  const names = namesOf(all);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      role="alert"
      data-editor-overlay=""
      className={noticeBox}
      onFocus={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget))
          from.current = relatedTarget;
      }}
    >
      <span className="min-w-0 flex-1 basis-60">
        {names.length ? (
          <strong className="block font-medium">{names.join(' · ')}</strong>
        ) : null}
        {commands.partFailed}
      </span>
      <Button
        size="sm"
        variant="secondary"
        onPress={press((one) => one.retry())}
      >
        {commands.retry}
      </Button>
      <Button size="sm" variant="ghost" onPress={press((one) => one.close())}>
        {commands.dismiss}
      </Button>
    </div>,
    document.body
  );
}

/** Adds a part to the notice for as long as it is wanted and not there. */
export function DemandFailure({
  name,
  onRetry,
  onClose,
}: {
  name?: PartName;
  onRetry: () => void;
  onClose?: () => void;
}) {
  const label = name?.(useFirstMessages());
  const latest = useLatest({ onRetry, onClose });
  const [mine, setMine] = useState<Failure | null>(null);
  const [closed, setClosed] = useState(false);
  const join = useCallback(
    (mark: HTMLElement | null) => {
      if (!mark) return;
      const failure: Failure = {
        name: label,
        retry: () => latest.current.onRetry(),
        close: () => {
          setClosed(true);
          latest.current.onClose?.();
        },
      };
      setMine(failure);
      setFailures([...failures, failure]);
      return () => setFailures(failures.filter((other) => other !== failure));
    },
    [label, latest]
  );
  const all = useSyncExternalStore(watch, readFailures, readFailures);
  if (closed) return null;
  return (
    <>
      <span ref={join} hidden />
      {mine && all[0] === mine ? <FailureNotice all={all} /> : null}
    </>
  );
}
