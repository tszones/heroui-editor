import { expect, test } from 'bun:test';
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  createEditor,
  type LexicalNode,
} from 'lexical';
import { $liftImage } from '../src/image-lift.ts';
import { $createImageNode, ImageNode } from '../src/image-node.tsx';

const outline = (node: LexicalNode): string =>
  $isElementNode(node)
    ? `(${node.getChildren().map(outline).join(' ')})`
    : node instanceof ImageNode
      ? node.getImage().altText
      : node.getTextContent().replace('\n', '/');

function lifted(...content: string[]): string {
  const editor = createEditor({
    nodes: [ImageNode],
    onError(error) {
      throw error;
    },
  });
  editor.registerNodeTransform(ImageNode, $liftImage);
  editor.update(
    () => {
      const line = $createParagraphNode().append(
        ...content.map((part) =>
          part === '/'
            ? $createLineBreakNode()
            : /^[A-Z]$/.test(part)
              ? $createImageNode({ src: '/sea.webp', altText: part })
              : $createTextNode(part)
        )
      );
      $getRoot().clear().append(line);
    },
    { discrete: true }
  );
  return editor
    .getEditorState()
    .read(() => $getRoot().getChildren().map(outline).join(' '));
}

test('a picture leaves the paragraph it was pasted into', () => {
  expect(lifted('A')).toBe('A');
  expect(lifted('A', 'B')).toBe('A B');
  expect(lifted('left', 'A', 'right')).toBe('(left) A (right)');
  expect(lifted('left', '/', 'A', '/', 'right', 'B')).toBe(
    '(left) A (right) B'
  );
});
