import {
  $applyNodeReplacement,
  type DOMConversionMap,
  type DOMExportOutput,
  type NodeKey,
  type SerializedLexicalNode,
  type SerializedPartial,
} from 'lexical';
import { fileClasses } from './block-classes.ts';
import { demandPart } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';
import {
  type EditorFile,
  fileBytes,
  fileName,
  fileSource,
  formatBytes,
} from './file-source.ts';
import { UploadedNode } from './uploaded-node.ts';

export type SerializedFileNode = SerializedLexicalNode &
  EditorFile & { upload?: string };

// Documents without files never download the card.
const FileView = demandPart(
  demandStore(() => import('./file-view.tsx')),
  (part) => part.default,
  {
    name: (_, { file }) => file.name,
    placeholder: ({ file }) => (
      <div className={fileClasses.box}>
        <span className={fileClasses.name}>{file.name}</span>
      </div>
    ),
  }
);

/** A downloadable file: name, size and a link. */
export class FileNode extends UploadedNode {
  __size: number | undefined;

  static getType() {
    return 'attachment';
  }
  static clone(node: FileNode) {
    return new FileNode(
      node.__src,
      node.__name,
      node.__upload,
      node.__size,
      node.__key
    );
  }
  constructor(src = '', name = '', upload = '', size?: number, key?: NodeKey) {
    super(fileSource(src), name, upload, key);
    this.__size = size;
  }
  /** An address that may not be opened changes nothing. */
  override setSource(src: string): this {
    const checked = fileSource(src);
    return checked ? super.setSource(checked) : this;
  }
  static importJSON(data: SerializedPartial<SerializedFileNode>) {
    return $createFileNode(
      { src: data.src ?? '', name: data.name ?? '', size: data.size },
      data.upload
    ).updateFromJSON(data);
  }
  exportJSON(): SerializedFileNode {
    const upload = this.getUpload();
    return {
      ...super.exportJSON(),
      ...this.getFile(),
      ...(upload ? { upload } : {}),
    };
  }
  static importDOM(): DOMConversionMap {
    return {
      figure: (element) => {
        const link = element.querySelector('a');
        const src = fileSource(link?.getAttribute('href'));
        if (!element.hasAttribute('data-attachment') || !src) return null;
        return {
          priority: 2,
          conversion: () => ({
            node: $createFileNode({
              src,
              name: link?.getAttribute('download') || link?.textContent || '',
              size: fileBytes(element.getAttribute('data-size')),
            }),
            after: () => [],
          }),
        };
      },
    };
  }
  exportDOM(): DOMExportOutput {
    const { src, name, size } = this.getFile();
    if (!src) return { element: null };
    const element = document.createElement('figure');
    const link = document.createElement('a');
    link.setAttribute('href', src);
    link.setAttribute('download', name);
    link.textContent = name;
    element.setAttribute('data-attachment', '');
    element.appendChild(link);
    if (size !== undefined) {
      element.setAttribute('data-size', String(size));
      element.appendChild(document.createTextNode(` (${formatBytes(size)})`));
    }
    return { element };
  }
  getFile(): EditorFile {
    const node = this.getLatest();
    return {
      src: node.__src,
      name: node.__name,
      ...(node.__size === undefined ? {} : { size: node.__size }),
    };
  }
  getTextContent() {
    return this.getName();
  }
  decorate() {
    return (
      <FileView
        nodeKey={this.__key}
        file={this.getFile()}
        upload={this.getUpload()}
      />
    );
  }
}

/** `upload` is the id of a running upload, for a file without an address yet. */
export function $createFileNode(file: EditorFile, upload?: string): FileNode {
  const src = fileSource(file.src);
  const name = fileName(file.name) || decodedLastPart(src);
  return $applyNodeReplacement(
    new FileNode(src, name, fileName(upload), fileBytes(file.size))
  );
}

/** `/files/a%20b.pdf?x=1` → `a b.pdf`, when a link came without a name. */
function decodedLastPart(src: string): string {
  if (!src || src.startsWith('data:')) return '';
  const part = src.split(/[?#]/)[0].split('/').at(-1) ?? '';
  try {
    return fileName(decodeURIComponent(part));
  } catch {
    return part;
  }
}
