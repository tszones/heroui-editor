import { expect, mock, test } from 'bun:test';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isTextNode,
  createEditor,
  type LexicalEditor,
} from 'lexical';
import { validateFlashcard } from '../site/lib/flashcard.ts';

function write(editor: LexicalEditor, text: string, discrete: boolean = true) {
  editor.update(
    () => {
      const paragraph = $createParagraphNode();
      if (text) paragraph.append($createTextNode(text));
      $getRoot().clear().append(paragraph);
    },
    { discrete: discrete ? true : undefined }
  );
}

function side(text: string) {
  const editor = createEditor();
  write(editor, text);
  const focus = mock(() => {});
  editor.focus = focus;
  return { editor, focus };
}

for (const blank of ['', '   ', '\t\n\u00a0\u3000']) {
  test(`an empty or whitespace-only question stays editable and receives focus (${JSON.stringify(blank)})`, () => {
    const front = side(blank);
    const back = side('保留答案');
    const answer = back.editor.getEditorState().toJSON();
    expect(validateFlashcard({ Front: front.editor, Back: back.editor })).toBe(
      'Front'
    );
    expect(front.focus).toHaveBeenCalledTimes(1);
    expect(back.focus).not.toHaveBeenCalled();
    expect(back.editor.getEditorState().toJSON()).toEqual(answer);
  });
}

test('an empty answer receives focus after the question has content', () => {
  const front = side('Question?');
  const back = side(' \n ');
  expect(validateFlashcard({ Front: front.editor, Back: back.editor })).toBe(
    'Back'
  );
  expect(front.focus).not.toHaveBeenCalled();
  expect(back.focus).toHaveBeenCalledTimes(1);
});

test('fixing each empty side permits testing and preserves both rich text documents', () => {
  const front = side('');
  const back = side('');
  const editors = { Front: front.editor, Back: back.editor };
  expect(validateFlashcard(editors)).toBe('Front');
  write(front.editor, '  中文问题？  ');
  expect(validateFlashcard(editors)).toBe('Back');
  write(back.editor, ' 中文答案 ');
  back.editor.update(
    () => {
      const text = $getRoot().getFirstDescendant();
      if ($isTextNode(text)) text.toggleFormat('bold');
    },
    { discrete: true }
  );
  const before = [front.editor, back.editor].map((editor) =>
    editor.getEditorState().toJSON()
  );
  expect(validateFlashcard(editors)).toBeNull();
  expect(validateFlashcard(editors)).toBeNull();
  expect(
    [front.editor, back.editor].map((editor) =>
      editor.getEditorState().toJSON()
    )
  ).toEqual(before);
});

test('validation reads a pending clear before permitting a mode change', () => {
  const front = side('Question?');
  const back = side('Answer');
  write(front.editor, '', false);
  expect(validateFlashcard({ Front: front.editor, Back: back.editor })).toBe(
    'Front'
  );
  expect(front.focus).toHaveBeenCalledTimes(1);
});

test('testing is blocked while an editor is not ready', () => {
  const front = side('Question?');
  expect(validateFlashcard({ Front: null, Back: null })).toBe('Front');
  expect(validateFlashcard({ Front: front.editor, Back: null })).toBe('Back');
});
