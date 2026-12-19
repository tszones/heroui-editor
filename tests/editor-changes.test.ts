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
  const details: EditorChangeDetails[] = [];
  const onChange = mock((..._args: [SerializedEditorState]) => {});
  registerDocumentChanges(editor, () => ({
    onChange,
    onChangeDetails: (value) => details.push(value),
  }));
  setText(editor, "中文 café e\u0301 👩‍👧‍👦 don't");
  editor.update(
    () => {
      $getRoot().append(
        $createParagraphNode().append($createTextNode('هذه مسودة'))
      );
    },
    { discrete: true }
  );

  expect(details).toHaveLength(2);
  const latest = details[1];
  expect(latest.state).toEqual(editor.getEditorState().toJSON());
  expect(latest.text).toBe("中文 café e\u0301 👩‍👧‍👦 don't\n\nهذه مسودة");
  expect(latest.isEmpty).toBe(false);
  const stats = editor.getEditorState().read($readDocumentStats);
  expect(latest.wordCount).toBe(stats.words);
  expect(latest.characterCount).toBe(stats.characters);
  expect(latest.wordCount).toBe(7);
  expect(latest).not.toHaveProperty('html');
  expect(onChange.mock.calls).toHaveLength(2);
  for (const [index, args] of onChange.mock.calls.entries()) {
    expect(args).toHaveLength(1);
    expect(args[0]).toBe(details[index].state);
  }
  expect(readDocumentStats(editor.getEditorState())).toBe(
    readDocumentStats(editor.getEditorState())
  );
});

test('empty documents and whitespace use structural emptiness, not character count', () => {
  const editor = setup();
  const onChangeDetails = mock((_details: EditorChangeDetails) => {});
  registerDocumentChanges(editor, () => ({ onChangeDetails }));
  setText(editor, 'content');
  editor.update(
    () => {
      $getRoot().clear();
    },
    { discrete: true }
  );
  expect(onChangeDetails.mock.lastCall?.[0]).toMatchObject({
    text: '',
    isEmpty: true,
    characterCount: 0,
    wordCount: 0,
  });
  setText(editor, '   ');
  expect(onChangeDetails.mock.lastCall?.[0]).toMatchObject({
    text: '   ',
    isEmpty: true,
    characterCount: 3,
    wordCount: 0,
  });
  editor.update(
    () => {
      $getRoot().clear().append($createHeadingNode('h2'));
    },
    { discrete: true }
  );
  expect(onChangeDetails.mock.lastCall?.[0]).toMatchObject({
    text: '',
    isEmpty: false,
    characterCount: 0,
    wordCount: 0,
  });
});

test('image-only documents are content without invoking HTML export', () => {
  const editor = setup();
  const onChangeDetails = mock((_details: EditorChangeDetails) => {});
  registerDocumentChanges(editor, () => ({ onChangeDetails }));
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
    expect(onChangeDetails.mock.lastCall?.[0]).toMatchObject({
      state: editor.getEditorState().toJSON(),
      text: '',
      isEmpty: false,
      characterCount: 0,
      wordCount: 0,
    });
    expect(exportDOM).not.toHaveBeenCalled();
  } finally {
    exportDOM.mockRestore();
  }
});

test('initialization and selection-only updates retain the legacy filter', () => {
  const editor = setup();
  const onChange = mock((_state: SerializedEditorState) => {});
  const onChangeDetails = mock((_details: EditorChangeDetails) => {});
  registerDocumentChanges(editor, () => ({ onChange, onChangeDetails }));
  setText(editor, 'loaded', INITIAL_STATE_TAG);
  setText(editor, 'seeded', SEED_TAG);
  editor.update(
    () => {
      $getRoot().selectEnd();
    },
    { discrete: true }
  );
  expect(onChange).not.toHaveBeenCalled();
  expect(onChangeDetails).not.toHaveBeenCalled();
  setText(editor, 'edited');
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChangeDetails).toHaveBeenCalledTimes(1);
});

test('read-only editors report programmatic content changes and clean up listeners', () => {
  const editor = setup();
  editor.setEditable(false);
  const onChangeDetails = mock((_details: EditorChangeDetails) => {});
  const remove = registerDocumentChanges(editor, () => ({ onChangeDetails }));
  setText(editor, 'programmatic');
  expect(onChangeDetails.mock.lastCall?.[0]).toMatchObject({
    state: editor.getEditorState().toJSON(),
    text: 'programmatic',
    isEmpty: false,
    characterCount: 12,
    wordCount: 1,
  });
  remove();
  setText(editor, 'unsubscribed');
  expect(onChangeDetails).toHaveBeenCalledTimes(1);
});

test('absent details avoid counting; callbacks can be replaced or disabled', () => {
  const editor = setup();
  const onChange = mock((_state: SerializedEditorState) => {});
  const onChangeDetails = mock((_details: EditorChangeDetails) => {});
  let callbacks: Pick<EditorProps, 'onChange' | 'onChangeDetails'> = {
    onChange,
  };
  registerDocumentChanges(editor, () => callbacks);
  const segment = spyOn(Intl.Segmenter.prototype, 'segment');
  try {
    setText(editor, '中文');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(segment).not.toHaveBeenCalled();
    callbacks = { onChangeDetails };
    setText(editor, '中文👩‍👧‍👦');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChangeDetails.mock.lastCall?.[0].characterCount).toBe(3);
    expect(segment).toHaveBeenCalledTimes(1);
    callbacks = {};
    setText(editor, 'disabled');
    expect(onChangeDetails).toHaveBeenCalledTimes(1);
    expect(segment).toHaveBeenCalledTimes(1);
  } finally {
    segment.mockRestore();
  }
});
