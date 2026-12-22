import { Surface } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalExtensionComposer } from '@lexical/react/LexicalExtensionComposer';
import { $createHeadingNode } from '@lexical/rich-text';
import { FloatingToolbar, herouiEditorExtension } from 'heroui-editor';
import {
  $createLineBreakNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  $isTextNode,
  $setSelection,
  defineExtension,
  type EditorUpdateOptions,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { FloatingToolbarPanel } from '../../../src/floating-toolbar-panel.tsx';
import { useMessages } from '../../i18n/provider.tsx';
import type { HeroTitleEditorProps } from './hero-title.tsx';
import { type Script, useReducedMotion, useStage } from './stage.ts';

/** The demo edits the document without taking focus from the page. */
const quietly: EditorUpdateOptions = {
  discrete: true,
  tag: [SKIP_DOM_SELECTION_TAG, HISTORY_MERGE_TAG],
};

function titleExtension(first: string, second: string) {
  return defineExtension({
    name: 'site/hero-title',
    dependencies: [herouiEditorExtension],
    theme: {
      heading: { h1: 'hero-title-line' },
      paragraph: 'hero-title-line',
      text: { bold: 'hero-title-bold', highlight: 'hero-title-mark' },
    },
    register: (editor) => {
      editor.update(() => {
        const heading = $createHeadingNode('h1').append(
          $createTextNode(first),
          $createLineBreakNode(),
          $createTextNode(second).setStyle('color: var(--hero-second)')
        );
        $getRoot().clear().append(heading);
      }, quietly);
      return () => {};
    },
  });
}

function $firstWords() {
  const heading = $getRoot().getFirstChild();
  const words = $isElementNode(heading) ? heading.getFirstChild() : null;
  return $isTextNode(words) ? words : null;
}

function selectFirstWords(editor: LexicalEditor) {
  editor.update(() => {
    const words = $firstWords();
    words?.select(0, words.getTextContentSize());
  }, quietly);
}

function highlightFirstWords(editor: LexicalEditor) {
  editor.update(() => {
    const words = $firstWords();
    if (words && !words.hasFormat('highlight')) words.toggleFormat('highlight');
  }, quietly);
}

type Phase = 'idle' | 'select' | 'toolbar' | 'press' | 'marked' | 'done';

function titleScript(
  editor: LexicalEditor,
  setPhase: (phase: Phase) => void
): Script {
  return async ({ wait }) => {
    await wait(250);
    setPhase('select');
    selectFirstWords(editor);
    await wait(520);
    setPhase('toolbar');
    await wait(620);
    setPhase('press');
    await wait(150);
    highlightFirstWords(editor);
    setPhase('marked');
    await wait(1100);
    editor.update(() => $setSelection(null), quietly);
    setPhase('done');
  };
}

function TitleStage({
  autoFocus,
  children,
}: HeroTitleEditorProps & { children: ReactNode }) {
  const [editor] = useLexicalComposerContext();
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>(autoFocus ? 'done' : 'idle');
  const script = useMemo(() => titleScript(editor, setPhase), [editor]);
  const stage = useStage(script, false);
  const { ref: play } = stage;
  const ref = useCallback(
    (element: HTMLDivElement | null) => {
      if (reduced) highlightFirstWords(editor);
      if (!autoFocus) return play(element);
      if (element) editor.focus();
    },
    [autoFocus, editor, play, reduced]
  );
  const takeOver = () => {
    stage.takeOver();
    setPhase('done');
  };
  return (
    <div
      ref={ref}
      className="hero-title"
      data-phase={reduced ? 'done' : phase}
      onPointerDownCapture={takeOver}
      onFocusCapture={takeOver}
    >
      {children}
      {phase === 'done' || reduced ? null : (
        <div className="hero-title-toolbar" aria-hidden="true" inert>
          <Surface className="rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay">
            <FloatingToolbarPanel onLink={() => undefined} />
          </Surface>
        </div>
      )}
    </div>
  );
}

export function HeroTitleEditor({ autoFocus }: HeroTitleEditorProps) {
  const { hero } = useMessages();
  const extension = useMemo(
    () => titleExtension(hero.titleLine1, hero.titleLine2),
    [hero.titleLine1, hero.titleLine2]
  );
  return (
    <LexicalExtensionComposer extension={extension} contentEditable={null}>
      <TitleStage autoFocus={autoFocus}>
        <ContentEditable
          aria-label={hero.editorLabel}
          spellCheck={false}
          className="hero-title-input"
        />
      </TitleStage>
      <FloatingToolbar />
    </LexicalExtensionComposer>
  );
}
