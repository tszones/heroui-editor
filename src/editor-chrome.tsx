import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  type ComponentPropsWithRef,
  isValidElement,
  type ReactElement,
  useCallback,
} from 'react';

import { cn } from './cn.ts';
import type { ToolbarPosition } from './editor-config.ts';
import { FindReplace } from './find-replace.tsx';
import { EditorToolbar, ToolbarLayoutProvider } from './toolbar.tsx';
import { dockOnKeyboard } from './writing-on-demand.tsx';

type ToolbarProp = boolean | 'compact' | ReactElement;

/** Plate under translucent toolbar and status fills. */
export function EditorChromePlate({
  children,
  className,
  ...rest
}: ComponentPropsWithRef<'div'>) {
  return (
    <div
      {...rest}
      className={cn(
        'min-w-0 shrink-0 bg-surface text-surface-foreground',
        className
      )}
    >
      {children}
    </div>
  );
}

export function EditorToolbarSlot({
  toolbar,
  position,
}: {
  toolbar: ToolbarProp;
  position: ToolbarPosition;
}) {
  const [editor] = useLexicalComposerContext();
  const attach = useCallback(
    (bar: HTMLDivElement | null) => {
      if (!bar?.parentElement) return;
      return dockOnKeyboard(bar.parentElement, bar, () =>
        editor.getRootElement()
      );
    },
    [editor]
  );
  return (
    <EditorChromePlate data-toolbar-slot="">
      <EditorChromePlate ref={attach} data-toolbar-bar="">
        <ToolbarLayoutProvider
          variant={toolbar === 'compact' ? 'compact' : 'full'}
          position={position}
        >
          <ToolbarBody toolbar={toolbar} position={position} />
        </ToolbarLayoutProvider>
      </EditorChromePlate>
    </EditorChromePlate>
  );
}

function ToolbarBody({
  toolbar,
  position,
}: {
  toolbar: ToolbarProp;
  position: ToolbarPosition;
}) {
  if (toolbar === true || toolbar === 'compact') return <EditorToolbar />;
  if (isValidElement(toolbar) && toolbar.type === EditorToolbar) return toolbar;
  const find = <FindReplace />;
  if (position === 'bottom') {
    return (
      <>
        {find}
        {toolbar}
      </>
    );
  }
  return (
    <>
      {toolbar}
      {find}
    </>
  );
}

/** Names the toolbar on the frame, for the styles that depend on it. */
