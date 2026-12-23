import { $getNodeByKey, $isElementNode, type LexicalEditor } from 'lexical';
import { useState, useSyncExternalStore } from 'react';
import type { OutlineEntry } from './outline.ts';
import { readActiveHeading, scrollToHeading } from './outline-position.ts';
import { withKnownBars } from './pinned-bars.ts';
import { isTouchScreen } from './platform.ts';
import { returnToEditor } from './return-to-editor.ts';
import { followScroll, isOnScreen } from './scroll-reach.ts';
import {
  type EditorInstanceOptions,
  useEditorInstance,
} from './use-editor-instance.ts';
import { useOutline } from './use-outline.ts';

/** Follows the heading at the top of the screen. */
class ActiveHeading {
  private key: string | null = null;
  /** A heading near the end cannot reach the top, so remember the choice. */
  private chosen: string | null = null;
  private frame = 0;
  private notify = () => {};

  constructor(readonly editor: LexicalEditor) {}

  getSnapshot = () => this.key;
  getServerSnapshot = () => null;

  subscribe = (notify: () => void) => {
    this.notify = notify;
    const events = new AbortController();
    const options = { signal: events.signal, capture: true, passive: true };
    const root = () => this.editor.getRootElement();
    followScroll({
      root,
      isMovedBy: () => isOnScreen(root()),
      follow: this.schedule,
      signal: events.signal,
    });
    window.addEventListener('resize', this.schedule, options);
    for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown'])
      window.addEventListener(type, this.release, options);
    const unregister = this.editor.registerUpdateListener(this.schedule);
    this.schedule();
    return () => {
      events.abort();
      unregister();
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.notify = () => {};
    };
  };

  choose = (key: string) => {
    this.chosen = key;
    this.publish(key);
  };

  private release = () => {
    this.chosen = null;
  };

  private schedule = () => {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      this.publish(
        this.chosen ?? withKnownBars(() => readActiveHeading(this.editor))
      );
    });
  };

  private publish(key: string | null) {
    if (key === this.key) return;
    this.key = key;
    this.notify();
  }
}

function useActiveHeading(editor: LexicalEditor) {
  const [held, setHeld] = useState(() => new ActiveHeading(editor));
  let active = held;
  if (held.editor !== editor) {
    active = new ActiveHeading(editor);
    setHeld(active);
  }
  const key = useSyncExternalStore(
    active.subscribe,
    active.getSnapshot,
    active.getServerSnapshot
  );
  return { key, choose: active.choose };
}

export interface DocumentOutline {
  entries: readonly OutlineEntry[];
  /** Key of the section at the top of the screen. */
  activeKey: string | null;
  /** Scrolls to a heading and puts the caret in front of it. */
  goTo: (key: string) => void;
}

/** Headings of the document and the one being read. */
export function useDocumentOutline(
  options?: EditorInstanceOptions
): DocumentOutline;
/** @deprecated Pass `{ editor }`. */
export function useDocumentOutline(editor: LexicalEditor): DocumentOutline;
export function useDocumentOutline(
  options?: EditorInstanceOptions | LexicalEditor
): DocumentOutline {
  const editor = useEditorInstance('useDocumentOutline', options);
  const entries = useOutline(editor);
  const { key, choose } = useActiveHeading(editor);
  return {
    entries,
    activeKey: key,
    goTo: (heading) => {
      editor.update(
        () => {
          const node = $getNodeByKey(heading);
          if ($isElementNode(node)) node.selectStart();
        },
        { discrete: true, tag: ['skip-dom-selection', 'skip-scroll-into-view'] }
      );
      scrollToHeading(editor, heading);
      choose(heading);
      // On a phone focus would open the keyboard over the section.
      if (!isTouchScreen()) returnToEditor(editor);
    },
  };
}
