import { $isLinkNode, type LinkNode } from '@lexical/link';
import { HeadingNode } from '@lexical/rich-text';
import {
  $addUpdateTag,
  $getEditor,
  $getRoot,
  type EditorState,
  HISTORY_MERGE_TAG,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
  type NodeKey,
  RootNode,
  TextNode,
} from 'lexical';
import { CONTINUED_EDIT_TAG } from './editor-history.ts';
import { $sectionsOf } from './section-list.ts';
import { sectionOf } from './section-url.ts';

/** Letters that follow within this time are undone together. */
const PAUSE = 1000;

type Ids = Map<NodeKey, string | undefined>;

const $idsNow = (): Ids =>
  new Map($sectionsOf($getRoot()).map(({ key, id }) => [key, id]));

/** Links to a section of this document, also those in the same update. */
function $sectionLinks(editor: LexicalEditor): LinkNode[] {
  const state = editor._pendingEditorState ?? editor.getEditorState();
  return [...state._nodeMap.values()].filter(
    (node): node is LinkNode =>
      $isLinkNode(node) &&
      node.isAttached() &&
      sectionOf(node.getURL()) !== null
  );
}

const isInHeading = (node: LexicalNode) =>
  node.getParents().some((parent) => parent instanceof HeadingNode);

/**
 * `registerNodeTransform` also runs it on the whole document. This arrives while
 * somebody writes: that would take the caret out of an open field, and time.
 */
function addTransform<Node extends LexicalNode>(
  editor: LexicalEditor,
  klass: Klass<Node>,
  run: (node: Node) => void
): () => void {
  const transforms = editor._nodes.get(klass.getType())?.transforms;
  const transform = run as (node: LexicalNode) => void;
  transforms?.add(transform);
  return () => transforms?.delete(transform);
}

/**
 * A link names a section by the words of its heading. When those change, the
 * link changes with them, in the same undo step.
 */
export function registerSectionLinks(editor: LexicalEditor): () => void {
  let isTouched = false;
  let blocks = -1;
  let changed = 0;
  let wasComposing = false;
  /** The ids the links were last written for, while they are ahead. */
  let known: { state: EditorState; ids: Ids } | null = null;
  /** Headings whose words were taken out, before the new ones are typed. */
  const emptied: Ids = new Map();

  const $settle = (root: RootNode) => {
    const size = root.getChildrenSize();
    const isDue = isTouched || (blocks >= 0 && size !== blocks);
    isTouched = false;
    blocks = size;
    if (!isDue) return;
    const links = $sectionLinks($getEditor());
    if (links.length === 0) return;
    const state = editor.getEditorState();
    const isAhead =
      known && (known.state === state || editor.isComposing() || wasComposing);
    const before = isAhead && known ? known.ids : state.read($idsNow);
    const ids = $idsNow();
    known = { state, ids };
    const moved = new Map<string, string>();
    for (const [key, id] of before) {
      const old = id ?? emptied.get(key);
      emptied.delete(key);
      if (!old || !ids.has(key)) continue;
      const now = ids.get(key);
      if (!now) emptied.set(key, old);
      else if (now !== old) moved.set(old, now);
    }
    let hasChanged = false;
    for (const link of links) {
      const next = moved.get(sectionOf(link.getURL()) ?? '');
      if (!next) continue;
      link.setURL(`#${next}`);
      hasChanged = true;
    }
    if (!hasChanged) return;
    // Lexical joins letters to one undo step only when nothing else changes.
    const now = Date.now();
    if (now - changed < PAUSE) {
      $addUpdateTag(HISTORY_MERGE_TAG);
      $addUpdateTag(CONTINUED_EDIT_TAG);
    }
    changed = now;
  };
  return mergeRegister(
    addTransform(editor, TextNode, (node) => {
      isTouched ||= isInHeading(node);
    }),
    addTransform(editor, HeadingNode, () => {
      isTouched = true;
    }),
    addTransform(editor, RootNode, $settle),
    // Lexical skips the words an input method is still working on. They count
    // from where they were before it started.
    editor.registerUpdateListener(({ editorState, prevEditorState }) => {
      wasComposing = editor.isComposing();
      if (!wasComposing) known = null;
      else known ??= { state: editorState, ids: prevEditorState.read($idsNow) };
    })
  );
}
