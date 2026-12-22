import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import { createContext, type ReactNode, useContext } from 'react';
import { findSession } from './find-command.ts';
import { FindBar } from './panels-on-demand.tsx';

/** Set by `Editor` when the host brings its own panel or wants none. */
export const FindPanelContext = createContext<ReactNode | boolean>(true);

/** The default find bar. Renders nothing next to a panel of your own. */
export function FindReplace() {
  const panel = useContext(FindPanelContext);
  return panel === true ? <OpenFindBar /> : null;
}

function OpenFindBar() {
  const session = useLexicalSubscription(findSession);
  return session ? (
    <FindBar
      key={session.id}
      text={session.text}
      replace={session.replace}
      focus={session.focus}
    />
  ) : null;
}
