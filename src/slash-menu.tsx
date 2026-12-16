import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { mergeRegister } from '@lexical/utils';
import {
  $getSelection,
  $isRangeSelection,
  $isRootNode,
  $isRootOrShadowRoot,
  $isTextNode,
  COMMAND_PRIORITY_HIGH,
  KEY_ARROW_DOWN_COMMAND,
  KEY_ARROW_UP_COMMAND,
  KEY_ENTER_COMMAND,
  KEY_ESCAPE_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { useEffect, useMemo, useRef, useState } from 'react';
import { supportsBlock } from './block-registry.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useBuiltInImage, useImageInsertion } from './image-insert.tsx';
import { useInsertMenu } from './insert-menu.tsx';
import {
  filterSlashItems,
  runSlashItem,
  type SlashItem,
  slashItems,
} from './slash-menu-items.ts';
import { SlashMenuPanel } from './slash-menu-panel.tsx';
import { registerViewportDismiss } from './viewport-dismiss.ts';

interface SlashState {
  query: string | null;
  filtered: SlashItem[];
  activeIndex: number;
}

interface SlashActions {
  run: (item: SlashItem) => void;
  setActiveIndex: (update: (index: number) => number) => void;
  setQuery: (query: string | null) => void;
}

/** Reads the `/query` a collapsed caret sits in, at the start of a paragraph. */
function $readSlashQuery(): string | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;

  const anchor = selection.anchor.getNode();
  if (!$isTextNode(anchor)) return null;

  const block = $isRootOrShadowRoot(anchor)
    ? null
    : anchor.getTopLevelElementOrThrow();
  if (
    !block ||
    block.getType() !== 'paragraph' ||
    !$isRootNode(block.getParent())
  )
    return null;

  const text = block.getTextContent();
  if (text.length > 24 || !text.startsWith('/')) return null;
  if (selection.anchor.offset !== text.length) return null;

  return text.slice(1);
}

function readAnchorRect() {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;

  const rect = selection.getRangeAt(0).getBoundingClientRect();
  const width = 264;
  const left = Math.min(Math.max(rect.left, 8), window.innerWidth - width - 8);
  const above = rect.top - 14;
  const below = window.innerHeight - rect.bottom - 14;
  return below < 320 && above > below
    ? { bottom: window.innerHeight - rect.top + 6, left, maxHeight: above }
    : { top: rect.bottom + 6, left, maxHeight: below };
}

type SlashKey = 'enter' | 'down' | 'up' | 'escape';

function handleSlashKey(
  key: SlashKey,
  event: KeyboardEvent | null,
  state: SlashState,
  actions: SlashActions
): boolean {
  if (state.query === null) return false;
  if (key !== 'escape' && state.filtered.length === 0) return false;
  event?.preventDefault();

  if (key === 'enter') {
    const item = state.filtered[state.activeIndex];
    if (item) actions.run(item);
  } else if (key === 'down') {
    actions.setActiveIndex((index) =>
      Math.min(index + 1, state.filtered.length - 1)
    );
  } else if (key === 'up') {
    actions.setActiveIndex((index) => Math.max(index - 1, 0));
  } else {
    actions.setQuery(null);
  }
  return true;
}

function useSlashCommands(
  editor: LexicalEditor,
  stateRef: { current: SlashState },
  actions: SlashActions
): void {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  useEffect(() => {
    const handle = (key: SlashKey) => (event: KeyboardEvent | null) =>
      handleSlashKey(key, event, stateRef.current, actionsRef.current);

    return mergeRegister(
      editor.registerCommand(
        KEY_ENTER_COMMAND,
        handle('enter'),
        COMMAND_PRIORITY_HIGH
      ),
      editor.registerCommand(
        KEY_ARROW_DOWN_COMMAND,
        handle('down'),
        COMMAND_PRIORITY_HIGH
      ),
      editor.registerCommand(
        KEY_ARROW_UP_COMMAND,
        handle('up'),
        COMMAND_PRIORITY_HIGH
      ),
      editor.registerCommand(
        KEY_ESCAPE_COMMAND,
        handle('escape'),
        COMMAND_PRIORITY_HIGH
      )
    );
  }, [editor, stateRef]);
}

export function SlashMenu() {
  const [editor] = useLexicalComposerContext();
  const messages = useEditorMessages();
  const builtInImage = useBuiltInImage();
  const { openImage, imageDialog } = useImageInsertion(editor);
  const { items: inserts, dialog } = useInsertMenu(editor);
  const items = useMemo(
    () =>
      [...slashItems, ...inserts]
        .filter(
          ({ id }) =>
            (builtInImage || id !== 'image') && supportsBlock(editor, id)
        )
        .map((item) => ({
          ...item,
          label: messages.slash[item.id] ?? item.label,
        })),
    [builtInImage, messages, inserts, editor]
  );
  const [query, setQuery] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] =
    useState<ReturnType<typeof readAnchorRect>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = query === null ? [] : filterSlashItems(query, items);
  const stateRef = useRef<SlashState>({ query, filtered, activeIndex });
  stateRef.current = { query, filtered, activeIndex };

  const run = (item: SlashItem) => {
    runSlashItem(editor, item, openImage);
    setQuery(null);
  };

  useEffect(
    () =>
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          const nextQuery = $readSlashQuery();
          setQuery((current) => (current === nextQuery ? current : nextQuery));
          setActiveIndex(0);
        });
        setPosition(readAnchorRect());
      }),
    [editor]
  );

  useSlashCommands(editor, stateRef, { run, setActiveIndex, setQuery });
  useEffect(() => registerViewportDismiss(() => setQuery(null), panel), []);

  if (dialog) return dialog;
  if (imageDialog) return imageDialog;
  if (query === null || !position || filtered.length === 0) return null;

  return (
    <SlashMenuPanel
      panel={panel}
      items={filtered}
      activeIndex={activeIndex}
      position={position}
      onHover={setActiveIndex}
      onSelect={run}
    />
  );
}
