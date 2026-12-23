import { exportHtmlSource, exportMarkdown } from 'heroui-editor';
import type {
  LexicalEditor,
  SerializedEditorState,
} from 'heroui-editor/runtime';
import {
  type CleanOptions,
  childrenOf,
  cleanNodes,
  type JsonNode,
  type PictureFile,
  Pictures,
  withChildren,
} from './clean-document.ts';
import { finishMarkdown, type Marks, pickMarks } from './clean-text.ts';

export interface CleanResult {
  text: string;
  pictures: PictureFile[];
}

/** Bits of a text node, and the tags GitHub and others show in Markdown. */
const formats = [
  [8, 'ins'],
  [32, 'sub'],
  [64, 'sup'],
  [128, 'mark'],
] as const;
const code = 16;

const plain = (text: string): JsonNode => ({
  type: 'text',
  version: 1,
  text,
  format: 0,
  style: '',
  mode: 'normal',
  detail: 0,
});

/** Markdown has no sign for these formats, and joins lines without a mark. */
function markText(node: JsonNode, parent: string, marks: Marks): JsonNode[] {
  if (node.type === 'linebreak') {
    // The exporter writes `<br>` in tables.
    if (parent === 'tablecell') return [node];
    return parent === 'heading' ? [plain(' ')] : [plain(marks.break), node];
  }
  const format = Number(node.format ?? 0);
  if (node.type !== 'text' || format & code || !node.text?.trim())
    return [node];
  const used = formats.filter(
    ([bit, tag]) => format & bit && !(tag === 'ins' && parent === 'link')
  );
  const rest = formats.reduce((left, [bit]) => left & ~bit, format);
  return [
    ...used.map(([, tag]) => plain(marks[tag][0])),
    { ...node, format: rest },
    ...used.map(([, tag]) => plain(marks[tag][1])).reverse(),
  ];
}

function markNodes(nodes: JsonNode[], marks: Marks, parent = ''): JsonNode[] {
  return nodes.flatMap((node) => {
    if (!node.children) return markText(node, parent, marks);
    if (node.type === 'code') return [node];
    const inside = parent === 'tablecell' ? parent : (node.type ?? '');
    return [{ ...node, children: markNodes(node.children, marks, inside) }];
  });
}

const dropped = ['style', 'class', 'dir', 'spellcheck'];

/** The structure alone: no styles, and no wrapper that says nothing. */
function plainHtml(html: string): string {
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  for (const element of body.querySelectorAll('*')) {
    for (const name of dropped) element.removeAttribute(name);
    if (element.tagName === 'SPAN' && !element.attributes.length)
      element.replaceWith(...element.childNodes);
  }
  for (const cell of body.querySelectorAll('td, th')) {
    const [only, ...others] = cell.children;
    if (only?.tagName === 'P' && !others.length)
      cell.replaceChildren(...only.childNodes);
  }
  for (const block of body.querySelectorAll('pre')) {
    for (const line of block.querySelectorAll('br')) line.replaceWith('\n');
    const code = body.ownerDocument.createElement('code');
    code.append(...block.childNodes);
    block.append(code);
  }
  for (const group of body.querySelectorAll('colgroup')) group.remove();
  return body.innerHTML;
}

function nodesToHtml(
  editor: LexicalEditor,
  pick: (state: SerializedEditorState) => JsonNode[]
): string {
  return plainHtml(
    exportHtmlSource(editor, {
      prepare: (state) => withChildren(state, pick(state)),
    })
  );
}

export function cleanHtml(
  editor: LexicalEditor,
  options: CleanOptions
): CleanResult {
  const pictures = new Pictures();
  const html = nodesToHtml(editor, (state) =>
    cleanNodes(childrenOf(state), options, pictures)
  );
  return {
    text: html && `${pictures.restore(html)}\n`,
    pictures: pictures.files,
  };
}

export function cleanMarkdown(
  editor: LexicalEditor,
  options: CleanOptions
): CleanResult {
  const pictures = new Pictures();
  const tables: string[] = [];
  let marks: Marks | undefined;
  const markdown = exportMarkdown(editor, {
    prepare(state) {
      const signs = pickMarks(JSON.stringify(state));
      marks = signs;
      const nodes = cleanNodes(childrenOf(state), options, pictures).map(
        (node) => {
          if (node.type !== 'table' || options.tables !== 'html') return node;
          tables.push(nodesToHtml(editor, () => [node]));
          return {
            type: 'paragraph',
            version: 1,
            children: [plain(signs.table)],
          };
        }
      );
      return withChildren(state, markNodes(nodes, signs));
    },
  });
  if (!marks) return { text: markdown, pictures: [] };
  return {
    text: pictures.restore(finishMarkdown(markdown, marks, tables)),
    pictures: pictures.files,
  };
}
