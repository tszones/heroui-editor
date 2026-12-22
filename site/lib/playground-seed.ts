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
  type SerializedEditorState,
} from 'lexical';
import type { Messages } from '../i18n/messages/index.ts';

export type PlaygroundDocument = Messages['playgroundDocument'];

const code = [
  "const absent = ['Ada'];",
  "const reviewers = ['Mina', 'Leo', 'Ada'].filter((name) => !absent.includes(name)).map((name) => ({ name, approved: false }));",
];

function markdownFor(document: PlaygroundDocument) {
  const [head, ...rows] = document.table;
  const row = (cells: string[]) => `| ${cells.join(' | ')} |`;
  const [first, second, third] = document.diagram;
  return [
    `## ${document.heading}`,
    '',
    document.intro,
    '',
    ...document.checks.map(
      (check, index) => `- [${index === 0 ? 'x' : ' '}] ${check}`
    ),
    '',
    `> ${document.quote}`,
    '',
    row(head),
    row(head.map(() => '---')),
    ...rows.map(row),
    '',
    '```tsx',
    ...code,
    '```',
    '',
    '```mermaid',
    'flowchart LR',
    `  A[${first}] --> B[${second}]`,
    `  B --> C[${third}]`,
    '```',
  ].join('\n');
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
  $convertFromMarkdownString(markdownFor(document), markdownTransformers);
  $getRoot().append($createParagraphNode());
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

const extendedNodeTypes = new Set([
  'media-embed',
  'equation',
  'pull-quote',
  'split',
  'split-lane',
  'ruby',
  'feedback',
  'heroui-comment-mark',
  'heroui-suggestion-mark',
  'heroui-suggestion-block',
]);

const baseNodeTypes = new Set([
  'root',
  'paragraph',
  'heading',
  'list',
  'listitem',
  'quote',
  'code',
  'link',
  'autolink',
  'linebreak',
  'text',
  'tab',
  'horizontalrule',
  'image',
  'table',
  'tablerow',
  'tablecell',
]);

function textOf(node: Record<string, unknown>): string {
  if (typeof node.text === 'string') return node.text;
  if (!Array.isArray(node.children)) return '';
  return node.children
    .map((child) =>
      child && typeof child === 'object'
        ? textOf(child as Record<string, unknown>)
        : ''
    )
    .filter(Boolean)
    .join(' ');
}

function paragraphFor(text: string) {
  return {
    type: 'paragraph',
    version: 1,
    format: '',
    indent: 0,
    direction: null,
    children: text
      ? [
          {
            type: 'text',
            version: 1,
            text,
            format: 0,
            style: '',
            mode: 'normal',
            detail: 0,
          },
        ]
      : [],
  };
}

function sanitizeNode(node: unknown): unknown[] {
  if (!node || typeof node !== 'object') return [node];
  const record = node as Record<string, unknown>;
  const type = typeof record.type === 'string' ? record.type : '';
  if (extendedNodeTypes.has(type)) {
    if (type.endsWith('-mark')) {
      return Array.isArray(record.children)
        ? sanitizeChildren(record.children)
        : [];
    }
    const text = textOf(record).trim();
    return text ? [paragraphFor(text)] : [];
  }
  if (type === 'root') {
    const children = Array.isArray(record.children)
      ? sanitizeChildren(record.children)
      : [];
    return [{ ...record, children }];
  }
  if (!baseNodeTypes.has(type)) return [];
  if (!Array.isArray(record.children)) return [record];
  return [{ ...record, children: sanitizeChildren(record.children) }];
}

function sanitizeChildren(children: unknown[]): unknown[] {
  return children.flatMap((child) => sanitizeNode(child));
}

/** Keep base-schema nodes when extendedNodes is turned off; extended blocks become text. */
export function baseSchemaState(
  state: SerializedEditorState
): SerializedEditorState {
  const root = sanitizeNode(state.root)[0] as SerializedEditorState['root'];
  return { ...state, root };
}
