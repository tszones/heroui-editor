import {
  isValidElement,
  type ReactElement,
  type ReactNode,
  useSyncExternalStore,
} from 'react';
import type { BlockDefinition, BlockViewProps } from './define-block.ts';

const never = () => () => {};

/** True on a server, and in the browser until its page has been taken over. */
export const useIsServer = () =>
  useSyncExternalStore(
    never,
    () => false,
    () => true
  );

/** What the language throws when code meets data it did not expect. */
const languageErrors = [TypeError, RangeError, SyntaxError, URIError];

type Inside = ReactElement<{
  children?: ReactNode;
  'data-block-content'?: string;
}>;

/** An object of the data in the place of text, which ends the render. */
function holdsObject(node: unknown): boolean {
  if (Array.isArray(node)) return node.some(holdsObject);
  if (typeof node !== 'object' || node === null) return false;
  if (isValidElement(node)) {
    const { props } = node as Inside;
    // What the writer typed was checked block by block.
    return !('data-block-content' in props) && holdsObject(props.children);
  }
  return !('$$typeof' in node || 'then' in node || Symbol.iterator in node);
}

/**
 * Runs a view so that its error stays here. `Suspense` would keep the rest of
 * the page too, but frameworks end a static page at the first error React sees.
 * Every other error goes on, since `use` and routers throw to be heard.
 */
export function GuardedView({
  definition,
  instead,
  ...props
}: BlockViewProps<object> & {
  definition: BlockDefinition;
  instead: ReactNode;
}): ReactNode {
  const isServer = useIsServer();
  if (!isServer) return definition.View(props);
  try {
    const shown = definition.View(props);
    if (!holdsObject(shown)) return shown;
    throw new TypeError('An object cannot be shown as text.');
  } catch (error) {
    if (!languageErrors.some((kind) => error instanceof kind)) throw error;
    console.error(`Block "${definition.type}":`, error);
    return instead;
  }
}
