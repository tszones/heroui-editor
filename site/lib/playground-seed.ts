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

const markdown = [
  '## Playground document',
  '',
  'Edit this text, select a word to format it, or type `/` on an empty line. Try `@Mi`, `:wave`, or `rel`.',
  '',
  '- [x] Open the configuration panel',
  '- [ ] Try a table, code block and Mermaid diagram',
  '- [ ] Toggle comments or AI suggestions',
  '',
  '> A quote block stays inside the same document and history.',
  '',
  '| Block | What to try |',
  '| --- | --- |',
  '| Table | Add a row or column |',
  '| Code | Switch the language |',
  '| Mermaid | Edit the diagram source |',
  '',
  '```tsx',
  "const message = 'Hello from the playground';",
  "const longLine = 'This deliberately long code line checks wrapping and horizontal scrolling inside the playground width.';",
  '```',
  '',
  '```mermaid',
  'flowchart LR',
  '  A[Configure] --> B[Edit]',
  '  B --> C[Copy config or JSX]',
  '```',
].join('\n');

function appendLane(
  block: ReturnType<typeof $createSplitBlockNode>,
  index: number,
  text: string
) {
  const lane = $splitLanes(block)[index];
  const paragraph = lane?.getFirstChild();
  if ($isParagraphNode(paragraph)) paragraph.append($createTextNode(text));
}

export function seedBasePlaygroundDocument() {
  $convertFromMarkdownString(markdown, markdownTransformers);
  $getRoot().append($createParagraphNode());
}

export function seedPlaygroundDocument() {
  seedBasePlaygroundDocument();
  const root = $getRoot();
  const reading = $createParagraphNode();
  reading.append(
    $createTextNode('Ruby reading: '),
    $createRubyNode('東京', 'とうきょう'),
    $createTextNode(' and inline math: '),
    $createEquationNode('a^2 + b^2 = c^2', true),
    $createTextNode('.')
  );
  root.append(
    reading,
    $createEquationNode('E = mc^2'),
    $createFeedbackNode({
      kind: 'poll',
      text: 'Which draft should we publish?',
      options: ['The photo essay', 'The interview'],
      selected: ['The interview'],
    }),
    $createFeedbackNode({
      kind: 'review',
      text: 'The opening paragraph draws me in.',
      rating: 4,
    })
  );
  const card = $createSplitBlockNode('card');
  appendLane(card, 0, 'Card title');
  appendLane(card, 1, 'Card body stays editable in the same document.');
  const collapsible = $createSplitBlockNode('collapsible');
  appendLane(collapsible, 0, 'What is inside this disclosure?');
  appendLane(collapsible, 1, 'A collapsible section with two editable lanes.');
  root.append(card, collapsible);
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
