import { HeadingNode } from '@lexical/rich-text';
import {
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { headingAnchors } from './heading-anchors.ts';
import { SuggestionMarkNode } from './suggestion-mark-node.tsx';

export interface HeadingLinkOptions {
  /**
   * Put before every id, for pages that show more than one document. Give
   * `DocumentReader` the same `idPrefix`, so a copied link opens there too.
   */
  idPrefix?: string;
  /** The address to copy. Defaults to the current page with `#` and the id. */
  url?: (id: string) => string;
}

/** What the page shows: a suggested deletion is gone there already. */
function $textOnPage(node: LexicalNode | null): string {
  if (node instanceof SuggestionMarkNode && node.getRole() === 'delete')
    return '';
  return $isElementNode(node)
    ? node.getChildren().map($textOnPage).join('')
    : (node?.getTextContent() ?? '');
}

/** Headings at any depth, in the order a reader meets them. */
function inOrder(editor: LexicalEditor, keys: Iterable<string>) {
  const found: { key: string; element: HTMLElement }[] = [];
  for (const key of keys) {
    const element = editor.getElementByKey(key);
    if (element) found.push({ key, element });
  }
  return found.sort((a, b) =>
    a.element.compareDocumentPosition(b.element) &
    Node.DOCUMENT_POSITION_FOLLOWING
      ? -1
      : 1
  );
}

/** Keeps the same ids on the headings as `DocumentReader` writes. */
export function registerHeadingIds(
  editor: LexicalEditor,
  prefix: string | undefined,
  onChange: () => void
): () => void {
  const keys = new Set<string>();
  const apply = () => {
    const headings = inOrder(editor, keys);
    const texts = editor
      .getEditorState()
      .read(() => headings.map(({ key }) => $textOnPage($getNodeByKey(key))));
    headingAnchors(texts, prefix).forEach((id, index) => {
      const { element } = headings[index];
      if (!id) element.removeAttribute('id');
      else if (element.id !== id) element.id = id;
    });
    onChange();
  };
  const stopMutations = editor.registerMutationListener(
    HeadingNode,
    (changes) => {
      for (const [key, change] of changes) {
        if (change === 'destroyed') keys.delete(key);
        else keys.add(key);
      }
    }
  );
  const stopUpdates = editor.registerUpdateListener(
    ({ dirtyElements, dirtyLeaves }) => {
      if (dirtyElements.size || dirtyLeaves.size) apply();
    }
  );
  apply();
  return () => {
    stopMutations();
    stopUpdates();
    for (const { element } of inOrder(editor, keys))
      element.removeAttribute('id');
  };
}

const headingSelector = 'h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]';

export function headingAt(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element
    ? target.closest<HTMLElement>(headingSelector)
    : null;
}

/** The heading above the caret, or above the reader when there is no caret. */
export function currentHeading(editor: LexicalEditor): HTMLElement | null {
  const root = editor.getRootElement();
  if (!root) return null;
  const caret = editor.getEditorState().read(() => {
    const selection = $getSelection();
    return $isRangeSelection(selection) ? selection.focus.key : null;
  });
  const element = caret && editor.getElementByKey(caret);
  const headings = [...root.querySelectorAll<HTMLElement>(headingSelector)];
  const above = headings.filter((heading) =>
    editor.isEditable() && element
      ? heading.contains(element) ||
        heading.compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING
      : heading.getBoundingClientRect().top < window.innerHeight / 3
  );
  return above.at(-1) ?? headings[0] ?? null;
}

export function sectionUrl(id: string, options: HeadingLinkOptions): string {
  if (options.url) return options.url(id);
  const url = new URL(window.location.href);
  url.hash = id;
  return url.href;
}

/**
 * Opens the section named in the address once its heading exists. A reader who
 * already started to scroll or type is left alone.
 */
export function followHash(editor: LexicalEditor) {
  let wanted = '';
  try {
    wanted = decodeURIComponent(window.location.hash.slice(1));
  } catch {
    // A damaged address opens the page at the top.
  }
  const stop = new AbortController();
  const { signal } = stop;
  for (const type of ['wheel', 'pointerdown', 'keydown'] as const)
    window.addEventListener(type, () => stop.abort(), {
      signal,
      capture: true,
      passive: true,
    });
  return {
    stop: () => stop.abort(),
    check: () => {
      if (!wanted || signal.aborted) return;
      const heading = [
        ...(editor.getRootElement()?.querySelectorAll(headingSelector) ?? []),
      ].find(({ id }) => id === wanted);
      if (!heading) return;
      stop.abort();
      heading.scrollIntoView({ block: 'start' });
    },
  };
}
