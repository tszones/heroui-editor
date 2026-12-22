import { describe, expect, test } from 'bun:test';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  createEditor,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  REDO_COMMAND,
  type SerializedEditorState,
  UNDO_COMMAND,
} from 'lexical';
import {
  applyInitialState,
  applySeed,
  isInitializationUpdate,
} from '../src/editor-history.ts';

function textOf(state: { read: (fn: () => string) => string }) {
  return state.read(() => $getRoot().getTextContent());
}

function currentText(
  history: ReturnType<typeof createEmptyHistoryState>
): string {
  const entry = history.current;
  if (!entry) throw new Error('Expected a current history entry');
  return textOf(entry.editorState);
}

function setup() {
  const editor = createEditor({
    onError(error) {
      throw error;
    },
  });
  const history = createEmptyHistoryState();
  registerHistory(editor, history, 0, () => 1000);
  // Mounting the editable attaches the root and commits an empty baseline.
  editor.update(
    () => {
      $getRoot().clear();
    },
    { discrete: true, tag: HISTORY_MERGE_TAG }
  );
  return { editor, history };
}

function typeText(editor: LexicalEditor, text: string) {
  editor.update(
    () => {
      const paragraph = $getRoot().getFirstChild();
      if (!$isElementNode(paragraph)) {
        throw new Error('Expected an initial paragraph');
      }
      paragraph.selectEnd().insertText(text);
    },
    { discrete: true }
  );
}

function serializedText(text: string): SerializedEditorState {
  const source = createEditor();
  source.update(
    () => {
      $getRoot()
        .clear()
        .append($createParagraphNode().append($createTextNode(text)));
    },
    { discrete: true }
  );
  return source.getEditorState().toJSON();
}

async function expectInitialContentIsUndoBaseline(
  apply: (editor: LexicalEditor) => void | Promise<void>,
  initialText: string
) {
  const { editor, history } = setup();
  await apply(editor);
  expect(history.undoStack).toHaveLength(0);
  expect(currentText(history)).toBe(initialText);

  editor.dispatchCommand(UNDO_COMMAND, undefined);
  expect(currentText(history)).toBe(initialText);

  typeText(editor, '!');
  expect(history.undoStack).toHaveLength(1);

  editor.dispatchCommand(UNDO_COMMAND, undefined);
  expect(currentText(history)).toBe(initialText);
  expect(history.undoStack).toHaveLength(0);

  editor.dispatchCommand(UNDO_COMMAND, undefined);
  expect(currentText(history)).toBe(initialText);

  editor.dispatchCommand(REDO_COMMAND, undefined);
  expect(currentText(history)).toBe(initialText + '!');
}

describe('initial editor history', () => {
  test('seeded content can be edited and undone without clearing the seed', async () => {
    await expectInitialContentIsUndoBaseline(async (editor) => {
      applySeed(editor, () => {
        $getRoot()
          .clear()
          .append(
            $createParagraphNode().append($createTextNode('Release checklist'))
          );
      });
      await Promise.resolve();
    }, 'Release checklist');
  });

  test('loaded initial state is not an undoable edit', async () => {
    await expectInitialContentIsUndoBaseline((editor) => {
      applyInitialState(
        editor,
        JSON.stringify(serializedText('Release notes'))
      );
    }, 'Release notes');
  });

  test('serialized object initial state uses the same history baseline', async () => {
    await expectInitialContentIsUndoBaseline((editor) => {
      applyInitialState(editor, serializedText('Reading group'));
    }, 'Reading group');
  });

  test('initialization tags are ignored as user edits', () => {
    expect(isInitializationUpdate(new Set([HISTORY_MERGE_TAG]))).toBe(true);
    expect(isInitializationUpdate(new Set(['heroui-editor:seed']))).toBe(true);
    expect(isInitializationUpdate(new Set(['heroui-editor:user']))).toBe(false);
  });
});
