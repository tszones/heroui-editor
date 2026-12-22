import { expect, mock, spyOn, test } from 'bun:test';
import { $createHeadingNode, HeadingNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  type LexicalEditor,
  type SerializedEditorState,
} from 'lexical';
import {
  $readDocumentStats,
  readDocumentStats,
} from '../src/document-stats.ts';
import { registerDocumentChanges } from '../src/editor-changes.ts';
import { INITIAL_STATE_TAG, SEED_TAG } from '../src/editor-history.ts';
import { $createImageNode, ImageNode } from '../src/image-node.tsx';
import type { EditorChangeDetails, EditorProps } from '../src/index.ts';

function setup() {
  return createEditor({
    nodes: [HeadingNode, ImageNode],
    onError(error) {
      throw error;
    },
  });
}

const watch = () =>
  mock((_state: SerializedEditorState, _details: EditorChangeDetails) => {});

function setText(editor: LexicalEditor, text: string, tag?: string) {
  editor.update(
    () => {
      $getRoot()
        .clear()
        .append($createParagraphNode().append($createTextNode(text)));
    },
    { discrete: true, tag }
  );
}

test('details use the committed state and the existing multilingual/grapheme stats', () => {
  const editor = setup();
  const onChange = watch();
  registerDocumentChanges(editor, () => onChange);
  setText(editor, "中文 café e\u0301 👩‍👧‍👦 don't");
  editor.update(
    () => {
      $getRoot().append(
        $createParagraphNode().append($createTextNode('هذه مسودة'))
      );
    },
    { discrete: true }
  );

  expect(onChange).toHaveBeenCalledTimes(2);
  const [state, latest] = onChange.mock.calls[1];
  expect(state).toEqual(editor.getEditorState().toJSON());
  expect(latest.state).toEqual(editor.getEditorState().toJSON());
  expect(latest.text).toBe("中文 café e\u0301 👩‍👧‍👦 don't\n\nهذه مسودة");
  expect(latest.isEmpty).toBe(false);
  const stats = editor.getEditorState().read($readDocumentStats);
  expect(latest.words).toBe(stats.words);
  expect(latest.characters).toBe(stats.characters);
  expect(latest.words).toBe(7);
  expect(latest).not.toHaveProperty('html');
  expect(readDocumentStats(editor.getEditorState())).toBe(
    readDocumentStats(editor.getEditorState())
  );
});

test('empty documents and whitespace use structural emptiness, not character count', () => {
  const editor = setup();
  const onChange = watch();
  registerDocumentChanges(editor, () => onChange);
  setText(editor, 'content');
  editor.update(
    () => {
      $getRoot().clear();
    },
    { discrete: true }
  );
  expect(onChange.mock.lastCall?.[1]).toMatchObject({
    text: '',
    isEmpty: true,
    characters: 0,
    words: 0,
  });
  setText(editor, '   ');
  expect(onChange.mock.lastCall?.[1]).toMatchObject({
    text: '   ',
    isEmpty: true,
    characters: 3,
    words: 0,
  });
  editor.update(
    () => {
      $getRoot().clear().append($createHeadingNode('h2'));
    },
    { discrete: true }
  );
  expect(onChange.mock.lastCall?.[1]).toMatchObject({
    text: '',
    isEmpty: false,
    characters: 0,
    words: 0,
  });
});

test('image-only documents are content without invoking HTML export', () => {
  const editor = setup();
  const onChange = watch();
  registerDocumentChanges(editor, () => onChange);
  const exportDOM = spyOn(ImageNode.prototype, 'exportDOM');
  try {
    editor.update(
      () => {
        $getRoot().append(
          $createImageNode({ src: '/image.png', altText: 'Image' })
        );
      },
      { discrete: true }
    );
    expect(onChange.mock.lastCall?.[1]).toMatchObject({
      state: editor.getEditorState().toJSON(),
      text: '',
      isEmpty: false,
      characters: 0,
      words: 0,
    });
    expect(exportDOM).not.toHaveBeenCalled();
  } finally {
    exportDOM.mockRestore();
  }
});

test('initialization and selection-only updates retain the legacy filter', () => {
  const editor = setup();
  const onChange = watch();
  registerDocumentChanges(editor, () => onChange);
  setText(editor, 'loaded', INITIAL_STATE_TAG);
  setText(editor, 'seeded', SEED_TAG);
  editor.update(
    () => {
      $getRoot().selectEnd();
    },
    { discrete: true }
  );
  expect(onChange).not.toHaveBeenCalled();
  setText(editor, 'edited');
  expect(onChange).toHaveBeenCalledTimes(1);
});

test('read-only editors report programmatic content changes and clean up listeners', () => {
  const editor = setup();
  editor.setEditable(false);
  const onChange = watch();
  const remove = registerDocumentChanges(editor, () => onChange);
  setText(editor, 'programmatic');
  expect(onChange.mock.lastCall?.[1]).toMatchObject({
    state: editor.getEditorState().toJSON(),
    text: 'programmatic',
    isEmpty: false,
    characters: 12,
    words: 1,
  });
  remove();
  setText(editor, 'unsubscribed');
  expect(onChange).toHaveBeenCalledTimes(1);
});

test('nothing is counted until it is read; the callback can go away', () => {
  const editor = setup();
  const onChange = watch();
  let current: EditorProps['onChange'] = onChange;
  registerDocumentChanges(editor, () => current);
  const segment = spyOn(Intl.Segmenter.prototype, 'segment');
  try {
    setText(editor, '中文👩‍👧‍👦');
    expect(segment).not.toHaveBeenCalled();
    expect(onChange.mock.lastCall?.[1].characters).toBe(3);
    expect(onChange.mock.lastCall?.[1].words).toBe(2);
    expect(segment).toHaveBeenCalledTimes(1);
    current = undefined;
    setText(editor, 'disabled');
    expect(onChange).toHaveBeenCalledTimes(1);
  } finally {
    segment.mockRestore();
  }
});
