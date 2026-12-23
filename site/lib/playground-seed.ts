import { $convertFromMarkdownString } from '@lexical/markdown';
import {
  $createEmbedNode,
  $createEquationNode,
  $createFeedbackNode,
  $createRubyNode,
  $createSplitBlockNode,
  $splitLanes,
  markdownTransformers,
} from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isParagraphNode,
} from 'lexical';
import type { BuilderBlockId } from './builder-blocks.ts';
import {
  codeMarkdown,
  type PlaygroundDocument,
  sampleMarkdown,
  tableMarkdown,
  tasks,
} from './playground-sample.ts';

function diagramMarkdown({
  diagram: [first, second, third],
}: PlaygroundDocument) {
  return [
    '```mermaid',
    'flowchart LR',
    `  A[${first}] --> B[${second}]`,
    `  B --> C[${third}]`,
    '```',
  ].join('\n');
}

function $read(parts: readonly string[]) {
  $convertFromMarkdownString(parts.join('\n\n'), markdownTransformers);
  $getRoot().append($createParagraphNode());
}

/** The same sample with nothing in it that `blocks` cannot show. */
export function $seedBlocks(
  document: PlaygroundDocument,
  blocks: readonly BuilderBlockId[]
) {
  $read([sampleMarkdown(document, blocks)]);
}

function $appendLane(
  block: ReturnType<typeof $createSplitBlockNode>,
  index: number,
  text: string
) {
  const lane = $splitLanes(block)[index];
  const paragraph = lane?.getFirstChild();
  if ($isParagraphNode(paragraph)) paragraph.append($createTextNode(text));
}

export function $seedBasePlayground(document: PlaygroundDocument) {
  $read([
    `## ${document.heading}`,
    document.intro,
    tasks(document),
    `> ${document.quote}`,
    tableMarkdown(document),
    codeMarkdown,
    diagramMarkdown(document),
  ]);
}

export function $seedPlayground(document: PlaygroundDocument) {
  $seedBasePlayground(document);
  const root = $getRoot();
  const reading = $createParagraphNode();
  reading.append(
    $createRubyNode(document.ruby.text, document.ruby.reading),
    $createTextNode(document.inline[0]),
    $createEquationNode('a^2 + b^2 = c^2', true),
    $createTextNode(document.inline[1])
  );
  root.append(
    reading,
    $createEquationNode('E = mc^2'),
    $createFeedbackNode({
      kind: 'poll',
      text: document.poll.text,
      options: document.poll.options,
      selected: document.poll.options.slice(1),
    }),
    $createFeedbackNode({ kind: 'review', text: document.review, rating: 4 })
  );
  for (const kind of ['card', 'collapsible'] as const) {
    const block = $createSplitBlockNode(kind);
    document[kind].forEach((text, index) => {
      $appendLane(block, index, text);
    });
    root.append(block);
  }
  root.append($createEmbedNode('https://www.youtube.com/watch?v=M7lc1UVf-VE'));
  root.append($createParagraphNode());
}
