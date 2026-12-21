import {
  type ComponentPropsWithoutRef,
  isValidElement,
  type ReactElement,
} from 'react';

import { cn } from './cn.ts';
import type { ToolbarPosition } from './editor-config.ts';
import { FindReplace } from './find-replace.tsx';
import { EditorToolbar, ToolbarLayoutProvider } from './toolbar.tsx';

type ToolbarProp = boolean | 'compact' | ReactElement;

/** Plate under translucent toolbar and status fills. */
export function EditorChromePlate({
  children,
  className,
  ...rest
}: ComponentPropsWithoutRef<'div'>) {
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
  return (
    <EditorChromePlate data-toolbar-slot="">
      <ToolbarLayoutProvider
        variant={toolbar === 'compact' ? 'compact' : 'full'}
        position={position}
      >
        <ToolbarBody toolbar={toolbar} position={position} />
      </ToolbarLayoutProvider>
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
