import {
  type ComponentType,
  type ReactNode,
  useCallback,
  useState,
  useSyncExternalStore,
} from 'react';
import { DemandNotice } from './demand-notice.tsx';
import type { DemandState, demandStore } from './demand-store.ts';
import type { FirstMessages } from './first-messages.tsx';
import { HeldField, nothingHeld, TakesOver } from './held-field.tsx';
import { useLatest } from './use-latest.ts';

export interface Waiting<Props> {
  /** What the notice's close button does when the download failed. */
  onClose?: (props: Props) => () => void;
  /** Takes the part's room, so nothing moves when it arrives. */
  placeholder?: (props: Props) => ReactNode;
  /** The part is one field. Takes the keys until it is there. */
  field?: { className?: string };
  /** What the part is called, for a notice that says what did not open. */
  name?: (messages: FirstMessages, props: Props) => string;
  /** The placeholder already says everything; do not add a notice. */
  quiet?: boolean | ((props: Props) => boolean);
}

/** A dialog would take the caret from somebody who went on writing. */
function GivesUp({ close }: { close: () => void }) {
  const latest = useLatest(close);
  const listen = useCallback(
    (mark: HTMLElement | null) => {
      if (!mark) return;
      const onInput = ({ target }: Event) => {
        if (target instanceof HTMLElement && target.isContentEditable)
          latest.current();
      };
      document.addEventListener('beforeinput', onInput, true);
      return () => document.removeEventListener('beforeinput', onInput, true);
    },
    [latest]
  );
  return <span ref={listen} hidden />;
}

/** A component that downloads its module the first time it renders. */
export function demandPart<Module, Props extends object>(
  store: ReturnType<typeof demandStore<Module>>,
  pick: (module: Module) => ComponentType<Props>,
  { onClose, placeholder, field, name, quiet }: Waiting<Props> = {}
) {
  const retry = () => void store.start();
  function Wait({
    props,
    state,
  }: {
    props: Props;
    state: DemandState<Module>;
  }) {
    const status = 'status' in state ? state.status : 'loading';
    const close = onClose?.(props);
    if (typeof quiet === 'function' ? quiet(props) : quiet) return null;
    return (
      <>
        <DemandNotice
          status={status}
          name={name && ((messages) => name(messages, props))}
          onRetry={retry}
          onClose={close}
        />
        {close && !field && status !== 'loading' ? (
          <GivesUp close={close} />
        ) : null}
      </>
    );
  }
  return function PartOnDemand(props: Props) {
    const state = useSyncExternalStore(
      store.subscribe,
      store.read,
      store.readOnServer
    );
    const [held] = useState(() => ({ current: nothingHeld() }));
    const [composing, setComposing] = useState(false);
    if ('module' in state && !composing) {
      const Part = pick(state.module);
      return field ? (
        <TakesOver held={held}>
          <Part {...props} />
        </TakesOver>
      ) : (
        <Part {...props} />
      );
    }
    return (
      <>
        {placeholder?.(props)}
        {field && name ? (
          <HeldField
            held={held}
            name={(messages) => name(messages, props)}
            className={field.className}
            onComposing={setComposing}
            onEscape={onClose?.(props)}
          />
        ) : null}
        <Wait props={props} state={state} />
      </>
    );
  };
}

/** The address of a link, wherever its field opens. */
export const linkField = {
  field: { className: 'w-full' },
  name: ({ commands }: FirstMessages) => commands.link,
  onClose: ({ onCancel }: { onCancel: () => void }) => onCancel,
};
