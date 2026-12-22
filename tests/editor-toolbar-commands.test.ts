import { describe, expect, test } from 'bun:test';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { ListItemNode, ListNode, registerList } from '@lexical/list';
import { HeadingNode, QuoteNode, registerRichText } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  type LexicalEditor,
} from 'lexical';
import {
  getEditorControlSnapshot,
  subscribeEditorControls,
} from '../src/editor-control-store.ts';
import {
  currentCommand,
  isCommandActive,
  runEditorCommand,
} from '../src/editor-toolbar-commands.ts';
import { readSelectionState } from '../src/use-selection-state.ts';

// Lexical applies some command-driven updates on a microtask when the command
// itself is dispatched from a non-discrete update.
function settle() {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function setup() {
  const editor = createEditor({
    nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode],
    onError(error) {
      throw error;
    },
  });
  const history = createEmptyHistoryState();
  const unregister = [
    registerRichText(editor),
    registerList(editor),
    registerHistory(editor, history, 0),
  ];
  editor.update(
    () => {
      $getRoot().clear().append($createParagraphNode());
    },
    { discrete: true }
  );
  editor.update(
    () => {
      const text = $createTextNode('Hello');
      $getRoot().clear().append($createParagraphNode().append(text));
      text.select(0, 5);
    },
    { discrete: true }
  );
  return {
    dispose: () => {
      for (const unregisterOne of unregister) unregisterOne();
    },
    editor,
  };
}

function selection(editor: LexicalEditor) {
  return editor.getEditorState().read(readSelectionState);
}

function text(editor: LexicalEditor) {
  return editor.getEditorState().read(() => $getRoot().getTextContent());
}

async function applyFormat(
  editor: LexicalEditor,
  command: Parameters<typeof runEditorCommand>[1]
) {
  runEditorCommand(editor, command);
  await settle();
}

describe('format commands', () => {
  test('toggles inline formats, also under an older name', async () => {
    const { editor, dispose } = setup();
    try {
      runEditorCommand(editor, 'bold');
      await settle();
      expect(isCommandActive('bold', selection(editor))).toBe(true);
      runEditorCommand(editor, currentCommand('strike'));
      await settle();
      expect(selection(editor).strikethrough).toBe(true);
      runEditorCommand(editor, 'bold');
      await settle();
      expect(selection(editor).bold).toBe(false);
    } finally {
      dispose();
    }
  });

  test('toggles alignment, heading, and lists', async () => {
    const { editor, dispose } = setup();
    try {
      await applyFormat(editor, 'align-center');
      expect(selection(editor).alignment).toBe('center');
      await applyFormat(editor, 'align-center');
      expect(selection(editor).alignment).toBeNull();
      await applyFormat(editor, currentCommand('heading-1'));
      expect(selection(editor).block).toBe('h1');
      await applyFormat(editor, 'h1');
      expect(selection(editor).block).toBe('paragraph');
      await applyFormat(editor, 'bullet');
      expect(selection(editor).block).toBe('bullet');
    } finally {
      dispose();
    }
  });

  test('does not change a read-only editor', async () => {
    const { editor, dispose } = setup();
    try {
      editor.setEditable(false);
      runEditorCommand(editor, 'italic');
      runEditorCommand(editor, 'clearFormatting');
      await settle();
      expect(selection(editor).italic).toBe(false);
      expect(text(editor)).toBe('Hello');
    } finally {
      dispose();
    }
  });
});

describe('history actions', () => {
  test('undo and redo restore text and report availability', async () => {
    const { editor, dispose } = setup();
    const unsubscribe = subscribeEditorControls(editor, () => undefined);
    try {
      editor.update(
        () => $getRoot().getLastDescendant()?.selectEnd().insertText('!'),
        { discrete: true }
      );
      expect(getEditorControlSnapshot(editor).canUndo).toBe(true);
      runEditorCommand(editor, 'undo');
      await settle();
      expect(text(editor)).toBe('Hello');
      expect(getEditorControlSnapshot(editor).canRedo).toBe(true);
      runEditorCommand(editor, 'redo');
      await settle();
      expect(text(editor)).toBe('Hello!');
    } finally {
      unsubscribe();
      dispose();
    }
  });

  test('clear formatting removes inline marks and keeps the words', async () => {
    const { editor, dispose } = setup();
    try {
      runEditorCommand(editor, 'bold');
      await settle();
      runEditorCommand(editor, 'clearFormatting');
      await settle();
      expect(selection(editor).bold).toBe(false);
      expect(text(editor)).toBe('Hello');
    } finally {
      dispose();
    }
  });

  test('editable changes are visible to subscribers', () => {
    const { editor, dispose } = setup();
    const unsubscribe = subscribeEditorControls(editor, () => undefined);
    try {
      editor.setEditable(false);
      expect(getEditorControlSnapshot(editor).editable).toBe(false);
    } finally {
      unsubscribe();
      dispose();
    }
  });
});
