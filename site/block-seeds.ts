import { $createCodeNode } from '@lexical/code';
import { $createListItemNode, $createListNode } from '@lexical/list';
import { $createHorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { $createHeadingNode, $createQuoteNode } from '@lexical/rich-text';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import type { Messages } from './i18n/messages/index.ts';

export interface BlockDemo {
  id: string;
  title: string;
  /** Markdown input rule that produces this block while typing. */
  shortcut: string | null;
  /** The `$`-prefixed call that produces the block programmatically. */
  api: string;
  seed: (text: BlockSamples) => void;
}

type BlockSamples = Messages['blockDemoLabels']['samples'];

function paragraphSeed(text: BlockSamples) {
  $getRoot().append(
    $createParagraphNode().append($createTextNode(text.paragraph))
  );
}

function headingSeed(tag: 'h1' | 'h2' | 'h3') {
  return (text: BlockSamples) => {
    $getRoot().append(
      $createHeadingNode(tag).append(
        $createTextNode(`${text.heading} ${tag.slice(1)}`)
      )
    );
  };
}

function listSeed(kind: 'bullet' | 'number') {
  return (text: BlockSamples) => {
    $getRoot().append(
      $createListNode(kind).append(
        ...text.items.map((item) =>
          $createListItemNode().append($createTextNode(item))
        )
      )
    );
  };
}

function checkSeed(text: BlockSamples) {
  $getRoot().append(
    $createListNode('check').append(
      ...text.tasks.map((task, index) =>
        $createListItemNode(index === 0).append($createTextNode(task))
      )
    )
  );
}

function quoteSeed(text: BlockSamples) {
  $getRoot().append($createQuoteNode().append($createTextNode(text.quote)));
}

function codeSeed() {
  $getRoot().append(
    $createCodeNode().append(
      $createTextNode('const blocks = await editor.read($listBlocks);')
    )
  );
}

function dividerSeed(text: BlockSamples) {
  $getRoot().append(
    $createParagraphNode().append($createTextNode(text.above)),
    $createHorizontalRuleNode(),
    $createParagraphNode().append($createTextNode(text.below))
  );
}

export const blockDemos: BlockDemo[] = [
  {
    id: 'paragraph',
    title: 'Paragraph',
    shortcut: null,
    api: '$createParagraphNode()',
    seed: paragraphSeed,
  },
  {
    id: 'heading-1',
    title: 'Heading 1',
    shortcut: '# ',
    api: "$createHeadingNode('h1')",
    seed: headingSeed('h1'),
  },
  {
    id: 'heading-2',
    title: 'Heading 2',
    shortcut: '## ',
    api: "$createHeadingNode('h2')",
    seed: headingSeed('h2'),
  },
  {
    id: 'heading-3',
    title: 'Heading 3',
    shortcut: '### ',
    api: "$createHeadingNode('h3')",
    seed: headingSeed('h3'),
  },
  {
    id: 'bulleted-list',
    title: 'Bulleted list',
    shortcut: '- ',
    api: "$createListNode('bullet')",
    seed: listSeed('bullet'),
  },
  {
    id: 'numbered-list',
    title: 'Numbered list',
    shortcut: '1. ',
    api: "$createListNode('number')",
    seed: listSeed('number'),
  },
  {
    id: 'checklist',
    title: 'Checklist',
    shortcut: '[] ',
    api: "$createListNode('check')",
    seed: checkSeed,
  },
  {
    id: 'quote',
    title: 'Quote',
    shortcut: '> ',
    api: '$createQuoteNode()',
    seed: quoteSeed,
  },
  {
    id: 'divider',
    title: 'Divider',
    shortcut: '--- + Enter',
    api: 'insertHorizontalRule(editor)',
    seed: dividerSeed,
  },
  {
    id: 'code-block',
    title: 'Code block',
    shortcut: '``` ',
    api: '$createCodeNode()',
    seed: codeSeed,
  },
];
