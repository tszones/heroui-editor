import { expect, test } from 'bun:test';
import { $createParagraphNode, $getRoot, createEditor } from 'lexical';
import { insertImage } from '../src/image-insert-command.ts';
import { ImageNode } from '../src/image-node.tsx';

function insert(image: Parameters<typeof insertImage>[1]) {
  const editor = createEditor({
    nodes: [ImageNode],
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      const line = $createParagraphNode();
      $getRoot().clear().append(line);
      line.select();
    },
    { discrete: true }
  );
  insertImage(editor, image);
  editor.update(() => {}, { discrete: true });
  const { children } = editor.getEditorState().toJSON().root;
  return children.find(({ type }) => type === 'image');
}

test('a caption given with an image becomes text of the document', () => {
  const image = insert({
    src: '/harbour.jpg',
    altText: 'Boats',
    displayWidth: 60,
    caption: 'The harbour',
  });
  expect(image).toMatchObject({
    type: 'image',
    displayWidth: 60,
    $slots: {
      caption: { type: 'paragraph', children: [{ text: 'The harbour' }] },
    },
  });
  expect(image).not.toHaveProperty('caption');
});

test('an image without a caption saves the same fields as before', () => {
  expect(insert({ src: '/a.png', altText: '' }) as object).toEqual({
    type: 'image',
    version: 1,
    src: '/a.png',
    altText: '',
  });
});
