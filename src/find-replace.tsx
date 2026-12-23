import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import { createContext, type ReactNode, useContext } from 'react';
import { closeFind, findSession } from './find-command.ts';
import { FindBar } from './panels-on-demand.tsx';
import { useEditorComposer } from './use-editor-instance.ts';

/** Set by `Editor` when the host brings its own panel or wants none. */
export const FindPanelContext = createContext<ReactNode | boolean>(true);

/** The default find bar. Renders nothing next to a panel of your own. */
export function EditorFindPanel() {
  const panel = useContext(FindPanelContext);
  return panel === true ? <OpenFindBar /> : null;
}

function OpenFindBar() {
  // Before Lexical's hook, which would fail with a message of its own.
  const editor = useEditorComposer();
  const session = useLexicalSubscription(findSession);
  return session ? (
    <FindBar
      key={session.id}
      text={session.text}
      replace={session.replace}
      focus={session.focus}
      close={() => closeFind(editor)}
    />
  ) : null;
}
