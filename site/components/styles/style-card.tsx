import { useCallback, useRef, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { isBlockStyleId } from '../../lib/block-style-groups.ts';
import type {
  ControlStyleId,
  StageDocument,
  StageDocumentId,
  StyleId,
} from '../../lib/component-styles.ts';
import { queueMount } from '../../lib/mount-queue.ts';
import { isPanelStyle } from '../../lib/panel-styles.ts';
import { BlockStage } from './block-stage.tsx';
import { StyleActions } from './style-actions.tsx';
import { StageFrame, StyleStage } from './style-stage.tsx';

/** Mounts on the screen, and unmounts again unless somebody typed in it. */
function useOnScreen() {
  const [isMounted, setMounted] = useState(false);
  const used = useRef(false);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    let cancel = () => {};
    const observer = new IntersectionObserver(
      (entries) => {
        cancel();
        const isNear = entries.at(-1)?.isIntersecting ?? false;
        if (isNear || !used.current)
          cancel = queueMount(() => setMounted(isNear));
      },
      // The first screen holds the hero's editor only, also on tall screens.
      { rootMargin: '160px 0px -32px' }
    );
    observer.observe(element);
    return () => {
      cancel();
      observer.disconnect();
    };
  }, []);
  const keep = () => {
    used.current = true;
  };
  return { isMounted, keep, ref };
}

const documents: Partial<Record<ControlStyleId, StageDocumentId>> = {
  'selection-toolbar-review': 'review',
  'selection-toolbar-side-rail': 'article',
  'selection-toolbar-bottom-bar': 'phone',
  'selection-toolbar-minimal': 'article',
  'toolbar-full': 'wide',
  'toolbar-document': 'article',
  'toolbar-labeled': 'wide',
  'toolbar-swipe': 'phone',
};

const panelDocument = (id: string): StageDocumentId =>
  id.startsWith('link') ? 'link' : 'guide';

function useDocument(id: ControlStyleId, index: number): StageDocument {
  const { componentStyles: t } = useMessages();
  const own = isPanelStyle(id) ? panelDocument(id) : documents[id];
  if (own) return t.documents[own];
  const sample = t.samples[index % t.samples.length];
  // Toolbars and their menus open over the words, so a heading is in the way.
  return id.startsWith('selection-toolbar') || id.startsWith('block-menu')
    ? { body: sample.body }
    : sample;
}

function ControlStage({ id, index }: { id: ControlStyleId; index: number }) {
  return <StyleStage id={id} document={useDocument(id, index)} />;
}

function Stage({ id, index }: { id: StyleId; index: number }) {
  return isBlockStyleId(id) ? (
    <BlockStage id={id} />
  ) : (
    <ControlStage id={id} index={index} />
  );
}

export function StyleCard({ id, index }: { id: StyleId; index: number }) {
  const { componentStyles: t } = useMessages();
  const { isMounted, keep, ref } = useOnScreen();
  return (
    <article
      ref={ref}
      className="style-card"
      data-style={id}
      onKeyDownCapture={keep}
      onPointerDownCapture={keep}
    >
      {isMounted ? <Stage id={id} index={index} /> : <StageFrame />}
      <div className="style-foot">
        <h3>{t.names[id]}</h3>
        <StyleActions id={id} />
      </div>
    </article>
  );
}
