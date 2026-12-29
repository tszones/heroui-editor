import { expect, mock, spyOn, test } from 'bun:test';
import { $createHeadingNode, HeadingNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  $isTextNode,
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
import { countWords, measureText } from '../src/text-stats.ts';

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

test('typing in a long document only segments the edited line', () => {
  const editor = setup();
  const onChange = watch();
  registerDocumentChanges(editor, () => onChange);
  const line = '中文'.repeat(50);
  editor.update(
    () => {
      for (let i = 0; i < 1000; i++) {
        $getRoot().append($createParagraphNode().append($createTextNode(line)));
      }
    },
    { discrete: true }
  );
  expect(onChange.mock.lastCall?.[1].characters).toBe(100000);

  const segment = spyOn(Intl.Segmenter.prototype, 'segment');
  try {
    for (let i = 1; i <= 3; i++) {
      editor.update(
        () => {
          const block = $getRoot().getChildAtIndex(500);
          const leaf = $isElementNode(block) ? block.getFirstDescendant() : null;
          if ($isTextNode(leaf)) leaf.spliceText(50, 0, '字');
        },
        { discrete: true }
      );
      expect(onChange.mock.lastCall?.[1].characters).toBe(100000 + i);
      expect(onChange.mock.lastCall?.[1].words).toBe(100000 + i);
    }
    expect(segment.mock.calls.map(([text]) => text.length)).toEqual([
      101, 102, 103,
    ]);
  } finally {
    segment.mockRestore();
  }
});

test('counts match the full text across line breaks and delayed reads', () => {
  const editor = setup();
  const onChange = watch();
  registerDocumentChanges(editor, () => onChange);
  const lines = ["don't", '👩‍👧‍👦 e\u0301', '中文', '', '中文'];
  function fullCounts(text: string) {
    const { cjk, other } = countWords(text);
    return { words: cjk + other, characters: measureText(text).characters };
  }
  const original = lines.join('\r\n');
  setText(editor, original);
  const first = onChange.mock.lastCall?.[1];
  for (const text of [lines.join('\n'), lines.join(''), '\n\n', '中文']) {
    setText(editor, text);
    expect(onChange.mock.lastCall?.[1]).toMatchObject(fullCounts(text));
    expect(first).toMatchObject(fullCounts(original));
  }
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
