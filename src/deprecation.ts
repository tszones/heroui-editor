import type { BaseSelection } from 'lexical';

// Bundlers replace this expression and drop a block that never runs.
declare const process: { env: { NODE_ENV?: string } };

/** The version that drops the names of 0.8. Also in scripts/rename-api/names.ts. */
const removedIn = '0.10';

const told = new Set<string>();

/** Names the current spelling once, in development only. */
export function warnOld(old: string, current: string) {
  if (process.env.NODE_ENV !== 'production' && !told.has(old)) {
    told.add(old);
    console.warn(
      `[heroui-editor] ${old} is now ${current}. The old spelling still works and goes away in ${removedIn}.`
    );
  }
}

/** `call` under its old name. */
export function renamed<Call extends (...args: never[]) => unknown>(
  old: string,
  current: string,
  call: Call
): Call {
  if (process.env.NODE_ENV === 'production') return call;
  return ((...args) => {
    warnOld(old, current);
    return call(...args);
  }) as Call;
}

export interface SelectionOptions {
  /** Where to do it, when focus has moved since. Defaults to the selection. */
  selection?: BaseSelection | null;
}

/** The selection used to be an argument of its own. */
export function selectionFrom(
  call: string,
  given: SelectionOptions | BaseSelection | null | undefined
): BaseSelection | null | undefined {
  if (!given || !('getNodes' in given)) return given?.selection;
  warnOld(`${call}(…, selection)`, `${call}(…, { selection })`);
  return given;
}
