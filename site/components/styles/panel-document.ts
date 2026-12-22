import { $createLinkNode } from '@lexical/link';
import {
  $createImageNode,
  createCommentThread,
  ImageNode,
  openFind,
} from 'heroui-editor';
import {
  $addUpdateTag,
  $createNodeSelection,
  $createTextNode,
  $getRoot,
  $setSelection,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  type RangeSelection,
  SKIP_DOM_SELECTION_TAG,
  type TextNode,
} from 'lexical';
import type { StageDocument } from '../../lib/component-styles.ts';
import type { PanelStyleId } from '../../lib/panel-styles.ts';
import { dropSamples } from './demo-upload.ts';

type RangeOf = (words: string) => RangeSelection | null;

function $textWith(words: string): TextNode | undefined {
  return $getRoot()
    .getAllTextNodes()
    .find((node) => node.getTextContent().includes(words));
}

export function $addLink({ link }: StageDocument) {
  if (!link) return;
  const node = $textWith(link.on);
  if (!node) return;
  const start = node.getTextContent().indexOf(link.on);
  const parts = node.splitText(start, start + link.on.length);
  const words = parts.find((part) => part.getTextContent() === link.on);
  words?.replace($createLinkNode(link.url).append($createTextNode(link.on)));
}

export function $addImage({ image }: StageDocument) {
  if (image)
    $getRoot()
      .getFirstChild()
      ?.insertAfter($createImageNode({ ...image, displayWidth: 70 }));
}

function $selectImage() {
  const image = $getRoot()
    .getChildren()
    .find((node) => node instanceof ImageNode);
  if (!image) return;
  const selection = $createNodeSelection();
  selection.add(image.getKey());
  $setSelection(selection);
}

function openLinkPanel(editor: LexicalEditor) {
  const link = editor.getRootElement()?.querySelector('a');
  // On a slow computer the text is not editable yet, and then a browser
  // follows the link: the whole page would leave for the sample's address.
  link?.addEventListener('click', (event) => event.preventDefault(), {
    once: true,
  });
  link?.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      clientY: link.getClientRects()[0]?.top,
    })
  );
}

const HOUR = 3_600_000;

function $addComments(
  editor: LexicalEditor,
  { comments = [] }: StageDocument,
  $rangeOf: RangeOf
) {
  comments.forEach(({ on, author, text }, index) => {
    createCommentThread(editor, {
      author,
      content: text,
      timestamp: new Date(Date.now() - (index * 5 + 2) * HOUR).toISOString(),
      selection: $rangeOf(on),
    });
  });
}

/** Opens a panel the way a reader would find it, without taking the focus. */
export function preparePanel(
  editor: LexicalEditor,
  document: StageDocument,
  id: PanelStyleId,
  $rangeOf: RangeOf
) {
  if (id.startsWith('link')) return openLinkPanel(editor);
  if (id.startsWith('upload')) return void dropSamples(editor);
  const quietly = (run: () => void) =>
    editor.update(
      () => {
        $addUpdateTag(SKIP_DOM_SELECTION_TAG);
        // Undo must not take the sample's own comments away.
        $addUpdateTag(HISTORY_MERGE_TAG);
        run();
      },
      { discrete: true }
    );
  if (id.startsWith('image')) quietly($selectImage);
  if (id.startsWith('find')) {
    quietly(() => $setSelection($rangeOf(document.query ?? '')));
    openFind(editor);
    quietly(() => $setSelection(null));
  }
  if (id.startsWith('comment')) {
    quietly(() => $addComments(editor, document, $rangeOf));
    const [first] = document.comments ?? [];
    // The caret inside the words opens their thread.
    requestAnimationFrame(() =>
      quietly(() => {
        const node = first && $textWith(first.on);
        node?.select(1, 1);
      })
    );
  }
}
