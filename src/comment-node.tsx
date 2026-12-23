import {
  $applyNodeReplacement,
  $isRangeSelection,
  type BaseSelection,
  type DOMExportOutput,
  type EditorConfig,
  ElementNode,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
} from 'lexical';
import { type CommentThread, readCommentThread } from './comment-types.ts';

export type SerializedCommentMarkNode = SerializedElementNode & {
  thread: CommentThread;
};

const markClass =
  'heroui-comment-mark cursor-pointer rounded-sm bg-warning/12 px-0.5 text-foreground decoration-warning/60 decoration-1 underline underline-offset-2 box-decoration-clone data-[active=true]:bg-accent/15 data-[active=true]:decoration-accent data-[resolved=true]:bg-transparent data-[resolved=true]:no-underline';

/** A saved thread that cannot be read. Its words are text like any other. */
const unreadable: CommentThread = {
  id: '',
  quote: '',
  comments: [],
  createdAt: '',
};

/** Inline anchor for a comment thread. Every marker stores its thread snapshot. */
export class CommentMarkNode extends ElementNode {
  __thread: CommentThread;

  static getType(): string {
    return 'heroui-comment-mark';
  }

  static clone(node: CommentMarkNode): CommentMarkNode {
    return new CommentMarkNode(node.__thread, node.__key);
  }

  constructor(thread: CommentThread, key?: NodeKey) {
    super(key);
    this.__thread = readCommentThread(thread) ?? unreadable;
  }

  static importJSON(serialized: SerializedCommentMarkNode): CommentMarkNode {
    return new CommentMarkNode(serialized.thread).updateFromJSON(
      serialized
    ) as CommentMarkNode;
  }

  exportJSON(): SerializedCommentMarkNode {
    return {
      ...super.exportJSON(),
      type: CommentMarkNode.getType(),
      thread: this.getLatest().__thread,
    };
  }

  getThread(): CommentThread {
    return this.getLatest().__thread;
  }

  setThread(thread: CommentThread): void {
    const valid = readCommentThread(thread);
    if (!valid) throw new TypeError('Invalid comment thread');
    this.getWritable().__thread = valid;
  }

  isInline(): true {
    return true;
  }

  canBeEmpty(): false {
    return false;
  }

  collapseAtStart(): false {
    return false;
  }

  /** Cutting exactly the commented words takes the comment along. */
  extractWithChild(_child: LexicalNode, selection: BaseSelection): boolean {
    return (
      $isRangeSelection(selection) &&
      selection.getTextContent().trim() === this.getTextContent().trim()
    );
  }

  createDOM(_config: EditorConfig): HTMLElement {
    const element = document.createElement('span');
    if (this.__thread === unreadable) return element;
    element.className = markClass;
    element.dataset.herouiCommentId = this.__thread.id;
    if (this.__thread.resolved) element.dataset.resolved = 'true';
    return element;
  }

  updateDOM(prevNode: CommentMarkNode, element: HTMLElement): boolean {
    if (prevNode.__thread.id !== this.__thread.id) return true;
    element.dataset.herouiCommentId = this.__thread.id;
    if (this.__thread.resolved) element.dataset.resolved = 'true';
    else delete element.dataset.resolved;
    return false;
  }

  exportDOM(): DOMExportOutput {
    return { element: document.createDocumentFragment() };
  }
}

export function $isCommentMarkNode(node: unknown): node is CommentMarkNode {
  return node instanceof CommentMarkNode;
}

export function $createCommentMarkNode(thread: CommentThread): CommentMarkNode {
  if (!readCommentThread(thread)) throw new TypeError('Invalid comment thread');
  return $applyNodeReplacement(new CommentMarkNode(thread));
}
