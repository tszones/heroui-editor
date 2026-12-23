import { $getSelection, type LexicalEditor } from 'lexical';
import { type ComponentProps, useState, useSyncExternalStore } from 'react';
import { cn } from './cn.ts';
import { DemandNotice } from './demand-notice.tsx';
import { demandStore } from './demand-store.ts';
import { documentParts } from './document-parts-store.ts';
import { watchEarlyTyping } from './early-typing.ts';
import { holdPaste } from './held-paste.ts';
import { warmPanels } from './panels-on-demand.tsx';
import { rememberPointer } from './resting-pointer.ts';
import { whenIdle } from './when-idle.ts';

type Writing = typeof import('./writing.tsx');

const writing = demandStore(() => import('./writing.tsx'));

/** For tests that type into an editor right after creating it. */
export const loadWriting = writing.start;

/** What a paste has to wait for, or null when it is there or cannot be had. */
function loadingConverters() {
  const parts = [writing, documentParts];
  const states = parts.map((part) => part.read());
  if (states.every((state) => 'module' in state)) return null;
  if (states.some((state) => 'status' in state && state.status === 'failed'))
    return null;
  return Promise.all(parts.map((part) => part.start()));
}

const signals = ['pointerover', 'focusin', 'keydown'] as const;

/**
 * Downloads the writing half after the first paint of an editor people can
 * write in, so it never delays the page and is there before the first key. A
 * pointer, the focus or a caret set by code asks for it at once. Shortcuts typed
 * before it arrives take effect then, and a paste waits for it. When it cannot be
 * had, typing and pasting still work, and a notice offers to try again. The
 * dialogs follow once somebody writes, so losing the connection later costs
 * nothing.
 */
export function registerWritingOnDemand(editor: LexicalEditor): () => void {
  let stopWriting: (() => void) | null = null;
  const early = watchEarlyTyping(editor);
  const attach = () => {
    const state = writing.read();
    if (stopWriting || !('module' in state)) return;
    early.stop();
    stopWriting = state.module.registerWriting(editor, early.paragraphs);
  };
  const stopPaste = holdPaste(editor, loadingConverters);
  const start = () => {
    if (editor.isEditable()) writing.warm();
  };
  const stopListening = writing.listen(attach);
  const stopRoot = editor.registerRootListener((root) => {
    if (!root) return;
    if (root.contains(root.ownerDocument.activeElement)) start();
    const stopIdle = whenIdle(start);
    const warm = () => whenIdle(warmPanels);
    root.addEventListener('focusin', warm, { once: true });
    root.addEventListener('pointerover', rememberPointer);
    for (const signal of signals) root.addEventListener(signal, start);
    return () => {
      stopIdle();
      root.removeEventListener('focusin', warm);
      root.removeEventListener('pointerover', rememberPointer);
      for (const signal of signals) root.removeEventListener(signal, start);
    };
  });
  const stopCaret = editor.registerUpdateListener(({ editorState }) => {
    if (!editorState.read($getSelection)) return;
    stopCaret();
    start();
  });
  attach();
  return () => {
    early.stop();
    stopPaste();
    stopCaret();
    stopListening();
    stopRoot();
    stopWriting?.();
  };
}

const useWriting = (now = false) =>
  useSyncExternalStore(
    now ? writing.subscribe : writing.listen,
    writing.read,
    writing.readOnServer
  );

export function WritingMenus(props: ComponentProps<Writing['WritingMenus']>) {
  // A page with parts of its own has downloaded most of this already.
  const custom =
    typeof props.slashMenu === 'object' ||
    typeof props.selectionToolbar === 'object';
  const state = useWriting(custom);
  const [closed, setClosed] = useState(false);
  if ('module' in state) return <state.module.WritingMenus {...props} />;
  return (
    <DemandNotice
      status={state.status === 'failed' && !closed ? 'failed' : 'loading'}
      name={({ commands, writing: texts }) =>
        `${texts.insert} · ${commands.formatting}`
      }
      onRetry={() => void writing.start()}
      onClose={() => setClosed(true)}
    />
  );
}

export function BlockContextMenu() {
  const state = useWriting();
  return 'module' in state ? <state.module.BlockContextMenu /> : null;
}

export function BlockStyleCorner() {
  const state = useWriting();
  return 'module' in state ? <state.module.BlockStyleCorner /> : null;
}

export function BlockTools(props: ComponentProps<Writing['BlockTools']>) {
  const state = useWriting();
  return 'module' in state ? <state.module.BlockTools {...props} /> : null;
}

export function CaptionField(props: ComponentProps<Writing['CaptionField']>) {
  const state = useWriting();
  if ('module' in state)
    return <state.module.CaptionField key={props.caption} {...props} />;
  return (
    <span
      className={cn(
        'flex h-7 min-w-0 items-center truncate px-1.5',
        props.className,
        !props.caption && 'text-muted'
      )}
    >
      {props.caption || props.label}
    </span>
  );
}

/** Asks for the menu, because somebody pressed its button. */
export function TableCellMenu(props: ComponentProps<Writing['TableCellMenu']>) {
  const state = useWriting(true);
  return 'module' in state ? <state.module.TableCellMenu {...props} /> : null;
}

export function TableTools(props: ComponentProps<Writing['TableTools']>) {
  const state = useWriting();
  return 'module' in state ? <state.module.TableTools {...props} /> : null;
}

/** Keeps the toolbar in reach while writing on a phone. Returns the cleanup. */
export function dockOnKeyboard(
  ...bar: Parameters<Writing['dockOnKeyboard']>
): () => void {
  let release: (() => void) | undefined;
  const attach = () => {
    const state = writing.read();
    if ('module' in state) release ??= state.module.dockOnKeyboard(...bar);
  };
  const stopListening = writing.listen(attach);
  attach();
  return () => {
    stopListening();
    release?.();
  };
}
