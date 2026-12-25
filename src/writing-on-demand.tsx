import { $createCodeNode } from '@lexical/code-core';
import { $createHorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { mergeRegister, type LexicalEditor } from 'lexical';
import { type ComponentProps, useState, useSyncExternalStore } from 'react';
import { betweenWords } from './between-words.ts';
import { isBlockAllowed } from './block-access.ts';
import { $acceptsBlockShortcut } from './block-tree.ts';
import { cn } from './cn.ts';
import { DemandNotice } from './demand-notice.tsx';
import { arrivalOf, demandStore } from './demand-store.ts';
import { documentParts } from './document-parts-store.ts';
import { watchEarlyBlocks } from './early-blocks.ts';
import { watchEarlyShortcut } from './early-shortcut.ts';
import { watchEarlyTyping } from './early-typing.ts';
import { fileUploads } from './file-uploads-on-demand.ts';
import { holdPaste } from './held-paste.ts';
import { imageWriting } from './image-writing-on-demand.ts';
import { giveMenuIcons } from './late-icon.tsx';
import { warmPanels } from './panels-on-demand.tsx';
import { rememberPointer } from './resting-pointer.ts';
import { whenIdle } from './when-idle.ts';
import { askBeforeWriting, whenLoaded } from './when-loaded.ts';

type Writing = typeof import('./writing.tsx');

const writing = demandStore(async () => {
  const part = await import('./writing.tsx');
  giveMenuIcons(part.menuIcons);
  return part;
});

/** For tests that type into an editor right after creating it. */
export const loadWriting = () =>
  Promise.all([writing.start(), imageWriting.start()]);

/** What a paste has to wait for, or null when it is there or cannot be had. */
function loadingConverters() {
  const parts = [writing, documentParts, imageWriting];
  const states = parts.map((part) => part.read());
  if (states.every((state) => 'module' in state)) return null;
  if (states.some((state) => 'status' in state && state.status === 'failed'))
    return null;
  return Promise.all(parts.map((part) => part.start()));
}

const pointing = ['pointerover', 'pointermove'] as const;

/** Without its part a file would be gone, so it waits for as long as it takes. */
function loadingFiles() {
  imageWriting.warm();
  const parts = [arrivalOf(imageWriting), arrivalOf(fileUploads)];
  return parts.some(Boolean) ? Promise.all(parts) : null;
}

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
  const early = watchEarlyTyping(
    editor,
    {
      code: isBlockAllowed(editor, 'code') ? $createCodeNode : undefined,
      divider: isBlockAllowed(editor, 'divider')
        ? $createHorizontalRuleNode
        : undefined,
    },
    $acceptsBlockShortcut
  );
  const stopShortcut = watchEarlyShortcut(editor);
  const blocks = watchEarlyBlocks(editor, writing.warm);
  const stopPaste = holdPaste(editor, loadingConverters, loadingFiles);
  const stopAsking = askBeforeWriting(editor, writing.warm);
  const stopRoot = editor.registerRootListener((root) => {
    if (!root) return;
    const warm = () => whenIdle(warmPanels);
    root.addEventListener('focusin', warm, { once: true });
    for (const signal of pointing)
      root.addEventListener(signal, rememberPointer);
    return () => {
      root.removeEventListener('focusin', warm);
      for (const signal of pointing)
        root.removeEventListener(signal, rememberPointer);
    };
  });
  const stopWriting = withWriting(({ registerWriting }) =>
    betweenWords(editor, () => {
      blocks.stop();
      return registerWriting(
        editor,
        early.finish(),
        blocks.added,
        stopShortcut()
      );
    })
  );
  return mergeRegister(
    stopWriting,
    stopRoot,
    stopAsking,
    stopPaste,
    blocks.stop,
    stopShortcut,
    early.stop
  );
}

/** Connects something as soon as the writing half is there. */
export const withWriting = (run: (writing: Writing) => () => void) =>
  whenLoaded(writing, run);

/** The writing half for keys that cannot wait, or null before it is there. */
export function readWriting(): Writing | null {
  const state = writing.read();
  return 'module' in state ? state.module : null;
}

/**
 * Runs a command of a button. One pressed very early waits for its code, and
 * the caret goes back to the text meanwhile, for whoever writes on.
 */
export function whileWriting(
  editor: LexicalEditor,
  run: (writing: Writing) => void
): void {
  const part = readWriting();
  if (part) {
    run(part);
    return;
  }
  editor.getRootElement()?.focus({ preventScroll: true });
  void writing.start().then(() => {
    const late = readWriting();
    if (late)
      betweenWords(editor, () => {
        run(late);
        return undefined;
      });
  });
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

export function BlockSettings(props: ComponentProps<Writing['BlockSettings']>) {
  const state = useWriting();
  return 'module' in state ? <state.module.BlockSettings {...props} /> : null;
}

export function BlockToolbar(props: ComponentProps<Writing['BlockToolbar']>) {
  const state = useWriting();
  return 'module' in state ? <state.module.BlockToolbar {...props} /> : null;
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
export const dockOnKeyboard = (...bar: Parameters<Writing['dockOnKeyboard']>) =>
  withWriting((part) => part.dockOnKeyboard(...bar));
