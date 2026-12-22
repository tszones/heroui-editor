import {
  type ComponentType,
  type ReactNode,
  useSyncExternalStore,
} from 'react';
import { DemandNotice } from './demand-notice.tsx';
import type { demandStore } from './demand-store.ts';

export interface Waiting<Props> {
  /** What the notice's close button does when the download failed. */
  onClose?: (props: Props) => () => void;
  /** Takes the part's room, so nothing moves when it arrives. */
  placeholder?: (props: Props) => ReactNode;
  /** The placeholder already says everything; do not add a notice. */
  quiet?: boolean;
}

/** A component that downloads its module the first time it renders. */
export function demandPart<Module, Props extends object>(
  store: ReturnType<typeof demandStore<Module>>,
  pick: (module: Module) => ComponentType<Props>,
  { onClose, placeholder, quiet }: Waiting<Props> = {}
) {
  return function PartOnDemand(props: Props) {
    const state = useSyncExternalStore(
      store.subscribe,
      store.read,
      store.readOnServer
    );
    if ('module' in state) {
      const Part = pick(state.module);
      return <Part {...props} />;
    }
    return (
      <>
        {placeholder?.(props)}
        {quiet ? null : (
          <DemandNotice
            status={state.status}
            onRetry={() => void store.start()}
            onClose={onClose?.(props)}
          />
        )}
      </>
    );
  };
}

/** Keeps focus in the toolbar while its field is on the way. */
export const heldRow = () => (
  <div tabIndex={-1} ref={(row) => row?.focus()} className="h-9 outline-none" />
);
