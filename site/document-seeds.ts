import { $createLinkNode } from '@lexical/link';
import { $createListItemNode, $createListNode } from '@lexical/list';
import { $createHeadingNode, $createQuoteNode } from '@lexical/rich-text';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

/** Blocks that carry alignment and indentation, which are element properties. */
export function blockFormatSeed() {
  const headline = $createParagraphNode();
  headline.setFormat('center');
  headline.append($createTextNode('Centered, because the block says so'));

  const nestedItem = $createListItemNode().append(
    $createTextNode('Nested one level in')
  );
  nestedItem.setIndent(1);
  const indented = $createListNode('bullet').append(
    $createListItemNode().append(
      $createTextNode('A list item at the base indent')
    ),
    nestedItem
  );

  $getRoot().append(
    headline,
    $createParagraphNode().append(
      $createTextNode(
        'Alignment and indent live on the element node, so they survive a JSON round-trip: '
      ),
      $createTextNode('format and indent').toggleFormat('code'),
      $createTextNode('.')
    ),
    indented
  );
}

/** One paragraph that carries every inline format the toolbar can toggle. */
export function inlineFormatsSeed() {
  $getRoot().append(
    $createParagraphNode().append(
      $createTextNode('bold').toggleFormat('bold'),
      $createTextNode('  '),
      $createTextNode('italic').toggleFormat('italic'),
      $createTextNode('  '),
      $createTextNode('underline').toggleFormat('underline'),
      $createTextNode('  '),
      $createTextNode('strikethrough').toggleFormat('strikethrough'),
      $createTextNode('  '),
      $createTextNode('inline code').toggleFormat('code'),
      $createTextNode('  — and the rest is plain text you can type over.')
    )
  );
}

export function compactSeed() {
  $getRoot().append(
    $createParagraphNode().append(
      $createTextNode('A comment box, a caption field, a quick note: '),
      $createTextNode('the same editor').toggleFormat('bold'),
      $createTextNode(' without the toolbar chrome.')
    )
  );
}

export function readOnlySeed() {
  $getRoot().append(
    $createHeadingNode('h3').append($createTextNode('Published output')),
    $createParagraphNode().append(
      $createTextNode('Read-only mode keeps the document, the theme, and the '),
      $createTextNode('block structure').toggleFormat('italic'),
      $createTextNode(' — it only disables editing.')
    ),
    $createQuoteNode().append(
      $createTextNode('Useful for previews and detail pages.')
    )
  );
}

export function editingSeed() {
  $getRoot().append(
    $createHeadingNode('h3').append($createTextNode('Try the editing chrome')),
    $createParagraphNode().append(
      $createTextNode('Put the caret on an empty line and type '),
      $createTextNode('/').toggleFormat('code'),
      $createTextNode(
        ' to open the insert menu. Select this sentence to get the selection toolbar.'
      )
    ),
    $createParagraphNode().append(
      $createTextNode('Links are first class: '),
      $createLinkNode('https://heroui.com').append($createTextNode('HeroUI')),
      $createTextNode(' was inserted as a real link node, not a styled span.')
    ),
    $createQuoteNode().append(
      $createTextNode('Type --- and press Enter for a divider.')
    )
  );
}
