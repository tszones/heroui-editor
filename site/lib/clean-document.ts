import type { SerializedEditorState } from 'heroui-editor/runtime';

export type HeadingStart = 'same' | 1 | 2 | 3;
export type TableOutput = 'markdown' | 'html' | 'none';

export interface CleanOptions {
  /** The level of the highest heading. The others move with it. */
  headings: HeadingStart;
  tables: TableOutput;
  images: 'keep' | 'none';
}

/** A picture that was inside the document, saved as a file beside it. */
export interface PictureFile {
  name: string;
  /** Its `data:` address. */
  source: string;
}

export interface JsonNode {
  [key: string]: unknown;
  type?: string;
  tag?: string;
  text?: string;
  src?: string;
  format?: unknown;
  children?: JsonNode[];
}

export const childrenOf = (state: SerializedEditorState) =>
  state.root.children as JsonNode[];

export const withChildren = (
  state: SerializedEditorState,
  children: JsonNode[]
) => ({ ...state, root: { ...state.root, children } }) as SerializedEditorState;

const levelOf = (node: JsonNode) => Number(node.tag?.slice(1));

function headingLevels(nodes: JsonNode[]): number[] {
  return nodes.flatMap((node) =>
    node.type === 'heading'
      ? [levelOf(node)]
      : headingLevels(node.children ?? [])
  );
}

const isEmpty = (node: JsonNode) =>
  node.type === 'paragraph' &&
  (node.children ?? []).every(
    ({ type, text }) =>
      type === 'linebreak' || (type === 'text' && !text?.trim())
  );

const extensions: Record<string, string> = { jpeg: 'jpg', 'svg+xml': 'svg' };

/** Markdown on another site cannot show a `data:` address, so it gets a file. */
export class Pictures {
  files: PictureFile[] = [];
  private base = 'https://picture.invalid/';

  /** The editor only takes full addresses. `restore` shortens them again. */
  address(source: string): string {
    const type = /^data:image\/([\w.+-]+)/i.exec(source)?.[1]?.toLowerCase();
    if (!type) return source;
    let file = this.files.find((known) => known.source === source);
    if (!file) {
      const name = `image-${this.files.length + 1}.${extensions[type] ?? type}`;
      file = { name, source };
      this.files.push(file);
    }
    return this.base + file.name;
  }

  restore(text: string): string {
    return text.replaceAll(this.base, '');
  }
}

/** The changes both formats share. */
export function cleanNodes(
  nodes: JsonNode[],
  options: CleanOptions,
  pictures: Pictures
): JsonNode[] {
  const levels = headingLevels(nodes);
  const shift =
    options.headings === 'same' || !levels.length
      ? 0
      : options.headings - Math.min(...levels);
  const clean = (list: JsonNode[]): JsonNode[] =>
    list.flatMap((node) => {
      if (node.type === 'image') {
        if (options.images === 'none') return [];
        return [{ ...node, src: pictures.address(String(node.src ?? '')) }];
      }
      if (node.type === 'table' && options.tables === 'none') return [];
      const next = node.children
        ? { ...node, children: clean(node.children) }
        : node;
      return node.type === 'heading'
        ? [{ ...next, tag: `h${Math.min(6, levelOf(node) + shift)}` }]
        : [next];
    });
  return clean(nodes).filter((node) => !isEmpty(node));
}
